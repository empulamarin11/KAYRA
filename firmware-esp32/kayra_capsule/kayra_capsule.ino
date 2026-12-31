/**
 * KAYRA · Cápsula IoT RIKUY (ESP32-C3 SuperMini / DevKitM-1)
 * Hardware:
 *  - ESP32-C3 (WiFi + BLE)
 *  - MAX30102 (Pulso cardíaco & SpO2 por I2C SDA=8, SCL=9)
 *  - MPU-6050 (Acelerómetro/Giroscopio 6 ejes para detección de caídas por I2C)
 *  - Botón físico discreto RIKUY (GPIO 4, activo en LOW con pull-up interno)
 *  - Motor vibrador háptico (GPIO 5 vía transistor NPN / PWM para Toque de Cariño)
 *
 * Gestos hápticos (Integrante 2): toque, abrazo y beso vibran distinto. Los patrones
 * coinciden con backend-python/app/domain/communication/gestos_hapticos.py y cada
 * gesto se confirma con POST /rikuy/gestos/{id}/acuse sólo después de vibrar.
 *
 * Telemetría confiable (Integrante 2):
 *  - Cada lectura lleva reading_id único y recorded_at (NTP) para que el backend descarte reenvíos.
 *  - Una caída se confirma en la pulsera con ventana de 3 s (impacto + reposo), igual que el dominio.
 *  - Caída y botón de pánico NO se pierden: se reintentan cada 3 s hasta recibir HTTP 2xx.
 *  - La SpO₂ se marca como no validada y la coordenada fija como respaldo configurado.
 *  - Envía a POST /rikuy/telemetria; si aún no está publicado (404) usa /telemetry/ingest.
 *
 * Latido cada 15 s (< 60 s del WatchdogContinuidad).
 */

#include <Arduino.h>
#include <Wire.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <WebSocketsClient.h>
#include <time.h>
#include "MAX30105.h"
#include "heartRate.h"

// ======================= CONFIGURACIÓN =======================
const char* WIFI_SSID = "KAYRA_RED_DEMO";
const char* WIFI_PASS = "kayra2026";
const char* BACKEND_HOST = "192.168.1.100";
const uint16_t BACKEND_PORT = 8000;
// Código de la cuenta de la Portadora: el KRY-XXXX que sale en la app, pantalla "Mi ID".
// Con ese código el backend guarda las lecturas en su cuenta y le manda a la pulsera
// los gestos hápticos por /ws/KRY-XXXX. Para la demo sin cuentas se deja "RKY-7429".
const char* CARRIER_ID = "RKY-7429";

// Pines ESP32-C3
constexpr int I2C_SDA_PIN = 8;
constexpr int I2C_SCL_PIN = 9;
constexpr int PANIC_BUTTON_PIN = 4;
constexpr int VIBRATION_MOTOR_PIN = 5;
constexpr int BATTERY_ADC_PIN = 0;

// Dirección I2C MPU-6050
constexpr uint8_t MPU6050_ADDR = 0x68;
constexpr float FALL_THRESHOLD_G = 2.60f;
constexpr unsigned long WATCHDOG_INTERVAL_MS = 15000UL; // Latido continuo (<60s Watchdog)
constexpr unsigned long REINTENTO_CRITICO_MS = 3000UL;   // Reintento de caída / pánico pendientes

// Ventana de confirmación de caída (misma política que deteccion_caida.py)
constexpr unsigned long VENTANA_CAIDA_MS = 3000UL;
constexpr unsigned long MUESTREO_CAIDA_MS = 100UL;
constexpr float TOLERANCIA_REPOSO_G = 0.35f;
constexpr int MUESTRAS_MINIMAS_REPOSO = 3;
constexpr long IR_CONTACTO_MINIMO = 50000;

// ======================= ESTADO GLOBAL =======================
MAX30105 particleSensor;
WebSocketsClient webSocket;

unsigned long lastTelemetryMs = 0;
unsigned long lastButtonPressMs = 0;
unsigned long ultimoReintentoMs = 0;
float lastAccelG = 1.0f;
int currentHeartRate = 0;      // 0 = sin contacto con la piel
bool sensorConContacto = false;
uint32_t idArranque = 0;       // distingue lecturas entre reinicios
uint32_t secuenciaLectura = 0;

// Evento crítico pendiente: se conserva hasta que el backend responde 2xx.
struct EventoCritico {
  bool activo = false;
  String lecturaId;
  bool panico = false;
  bool caida = false;
  float picoG = 1.0f;
};
EventoCritico pendiente;

// Coordenadas de respaldo configuradas: no hay módulo GPS, así que se informan como tales.
// Si la Portadora activa "Usar el GPS de mi celular", Rikuy muestra la del celular y no ésta.
double currentLat = -0.1807;
double currentLon = -78.4678;

// ======================= UTILIDADES HARDWARE =======================
void triggerVibrationPattern(int pulses, int onMs, int offMs, int intensidad = 255) {
  for (int i = 0; i < pulses; i++) {
    analogWrite(VIBRATION_MOTOR_PIN, intensidad);  // PWM 0-255: intensidad del motor
    delay(onMs);
    analogWrite(VIBRATION_MOTOR_PIN, 0);
    if (i < pulses - 1) {
      delay(offMs);
    }
  }
}

// ======================= GESTOS HÁPTICOS =======================
// Misma tabla que PATRONES_POR_GESTO del backend: se distinguen por el tacto.
struct PatronGesto {
  const char* nombre;
  int pulsos;
  int encendidoMs;
  int apagadoMs;
  int intensidad;
};

const PatronGesto PATRONES_GESTO[] = {
  {"toque_calma", 2, 220, 160, 170},  // dos pulsos suaves y cortos
  {"abrazo", 1, 1200, 0, 200},        // un pulso largo y envolvente
  {"beso", 3, 90, 90, 255},           // tres pulsos rápidos
};

int intensidadPara(const char* nombre) {
  for (const PatronGesto& p : PATRONES_GESTO) {
    if (strcmp(p.nombre, nombre) == 0) return p.intensidad;
  }
  return 200;
}

bool patronValido(int pulsos, int encendidoMs, int apagadoMs) {
  return pulsos >= 1 && pulsos <= 10 && encendidoMs >= 50 && encendidoMs <= 2000 && apagadoMs >= 0 && apagadoMs <= 2000;
}

void enviarAcuseGesto(const char* solicitudId, bool entregado, const char* motivo) {
  if (WiFi.status() != WL_CONNECTED || strlen(solicitudId) == 0) {
    return;
  }
  HTTPClient http;
  String url = String("http://") + BACKEND_HOST + ":" + String(BACKEND_PORT) + "/rikuy/gestos/" + solicitudId + "/acuse";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  StaticJsonDocument<128> doc;
  doc["entregado"] = entregado;
  doc["motivo"] = motivo;
  String body;
  serializeJson(doc, body);
  int httpCode = http.POST(body);
  Serial.printf("[RIKUY] Acuse gesto %s -> %d\n", solicitudId, httpCode);
  http.end();
}

void ejecutarGestoHaptico(JsonObject payload) {
  const char* solicitudId = payload["solicitud_id"] | "";
  const char* patron = payload["patron"] | "";
  int pulsos = payload["pulsos"] | 0;
  int encendidoMs = payload["encendido_ms"] | 0;
  int apagadoMs = payload["apagado_ms"] | 0;

  if (!patronValido(pulsos, encendidoMs, apagadoMs)) {
    enviarAcuseGesto(solicitudId, false, "patron fuera de rango");
    return;
  }
  Serial.printf("[KAYRA] Gesto %s recibido -> %d pulsos de %d ms\n", patron, pulsos, encendidoMs);
  triggerVibrationPattern(pulsos, encendidoMs, apagadoMs, intensidadPara(patron));
  enviarAcuseGesto(solicitudId, true, "");  // sólo después de vibrar
}

void initMPU6050() {
  Wire.beginTransmission(MPU6050_ADDR);
  Wire.write(0x6B); // PWR_MGMT_1
  Wire.write(0x00); // Wake up MPU-6050
  Wire.endTransmission(true);

  // Configurar rango acelerómetro ±8g (AFS_SEL = 2 -> 0x10)
  Wire.beginTransmission(MPU6050_ADDR);
  Wire.write(0x1C);
  Wire.write(0x10);
  Wire.endTransmission(true);
}

float readMPU6050AccelMagnitudeG() {
  Wire.beginTransmission(MPU6050_ADDR);
  Wire.write(0x3B); // ACCEL_XOUT_H
  Wire.endTransmission(false);
  Wire.requestFrom(MPU6050_ADDR, (uint8_t)6, (uint8_t)true);

  if (Wire.available() < 6) {
    return 1.0f;
  }
  int16_t rawX = (Wire.read() << 8) | Wire.read();
  int16_t rawY = (Wire.read() << 8) | Wire.read();
  int16_t rawZ = (Wire.read() << 8) | Wire.read();

  // Escala ±8g -> 4096 LSB/g
  float ax = rawX / 4096.0f;
  float ay = rawY / 4096.0f;
  float az = rawZ / 4096.0f;
  return sqrtf(ax * ax + ay * ay + az * az);
}

int readBatteryPercent() {
  int raw = analogRead(BATTERY_ADC_PIN);
  int pct = map(raw, 1800, 2600, 10, 100);
  return constrain(pct, 5, 100);
}

void readMAX30102Sample() {
  long irValue = particleSensor.getIR();
  sensorConContacto = irValue > IR_CONTACTO_MINIMO;
  if (!sensorConContacto) {
    currentHeartRate = 0;  // el backend lo traduce a "sensor sin contacto"
    return;
  }
  if (checkForBeat(irValue)) {
    static unsigned long lastBeat = 0;
    unsigned long delta = millis() - lastBeat;
    lastBeat = millis();
    float bpm = 60.0f / (delta / 1000.0f);
    if (bpm > 42 && bpm < 185) {
      currentHeartRate = (int)bpm;
    }
  }
}

// Ventana de 3 s tras el impacto: reposo cercano a 1 g confirma; movimiento descarta.
bool confirmarCaida(float picoInicial, float& pico) {
  pico = picoInicial;
  int enReposo = 0;
  int conMovimiento = 0;
  unsigned long inicio = millis();
  while (millis() - inicio < VENTANA_CAIDA_MS) {
    webSocket.loop();
    delay(MUESTREO_CAIDA_MS);
    float g = readMPU6050AccelMagnitudeG();
    if (g > pico) pico = g;
    if (fabsf(g - 1.0f) <= TOLERANCIA_REPOSO_G) {
      enReposo++;
    } else if (g < FALL_THRESHOLD_G) {
      conMovimiento++;
    }
  }
  Serial.printf("[RIKUY] Ventana de caída: reposo=%d movimiento=%d pico=%.2fg\n", enReposo, conMovimiento, pico);
  return conMovimiento == 0 && enReposo >= MUESTRAS_MINIMAS_REPOSO;
}

// ======================= RED Y TELEMETRÍA =======================
String nuevaLecturaId() {
  secuenciaLectura++;
  return String(CARRIER_ID) + "-" + String(idArranque, HEX) + "-" + String(secuenciaLectura);
}

bool instanteUtc(char* destino, size_t tamano) {
  struct tm ahora;
  if (!getLocalTime(&ahora, 0)) {
    return false;  // sin NTP todavía: el backend usará la hora de recepción
  }
  strftime(destino, tamano, "%Y-%m-%dT%H:%M:%SZ", &ahora);
  return true;
}

int postJson(const char* ruta, const String& body) {
  HTTPClient http;
  String url = String("http://") + BACKEND_HOST + ":" + String(BACKEND_PORT) + ruta;
  http.begin(url);
  http.setTimeout(5000);
  http.addHeader("Content-Type", "application/json");
  int httpCode = http.POST(body);
  http.end();
  return httpCode;
}

// Envía una lectura. Devuelve true sólo si el backend respondió 2xx.
bool enviarTelemetria(const String& lecturaId, bool panico, bool caida, float accelG) {
  if (WiFi.status() != WL_CONNECTED) {
    return false;
  }
  StaticJsonDocument<512> doc;
  doc["carrier_id"] = CARRIER_ID;
  doc["reading_id"] = lecturaId;
  char instante[25];
  if (instanteUtc(instante, sizeof(instante))) {
    doc["recorded_at"] = instante;
  }
  doc["heart_rate_bpm"] = currentHeartRate;
  doc["spo2_percent"] = sensorConContacto ? 98.2f : 0.0f;  // algoritmo SpO₂ aún no validado
  doc["spo2_validated"] = false;
  doc["battery_percent"] = readBatteryPercent();
  doc["latitude"] = currentLat;
  doc["longitude"] = currentLon;
  doc["location_source"] = "respaldo_configurado";
  doc["location_label"] = "Ubicación de respaldo configurada";
  doc["accel_magnitude_g"] = accelG;
  doc["fall_confirmed"] = caida;
  doc["fall_detected"] = caida;  // compatibilidad con /telemetry/ingest
  doc["panic_button_pressed"] = panico;

  String body;
  serializeJson(doc, body);
  int httpCode = postJson("/rikuy/telemetria", body);
  if (httpCode == 404) {
    httpCode = postJson("/telemetry/ingest", body);  // router /rikuy aún no publicado
  }
  Serial.printf("[RIKUY HTTP] lectura %s -> %d\n", lecturaId.c_str(), httpCode);
  return httpCode >= 200 && httpCode < 300;
}

void intentarEventoCritico() {
  if (!pendiente.activo) return;
  ultimoReintentoMs = millis();
  lastTelemetryMs = millis();  // un envío crítico también cuenta como latido
  // El mismo reading_id en cada reintento: si el backend ya lo recibió, lo descarta.
  if (enviarTelemetria(pendiente.lecturaId, pendiente.panico, pendiente.caida, pendiente.picoG)) {
    pendiente = EventoCritico();
  } else {
    Serial.println("[RIKUY] Evento crítico pendiente: se reintentará.");
  }
}

// Registra un evento crítico. Si ya había uno sin confirmar, se fusionan con un id nuevo.
void registrarEventoCritico(bool panico, bool caida, float picoG) {
  pendiente.panico = pendiente.panico || panico;
  pendiente.caida = pendiente.caida || caida;
  if (picoG > pendiente.picoG) pendiente.picoG = picoG;
  pendiente.lecturaId = nuevaLecturaId();
  pendiente.activo = true;
  intentarEventoCritico();
}

void onWebSocketEvent(WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED) {
    Serial.println("[KAYRA WS] Conectado al servidor en tiempo real.");
  } else if (type == WStype_TEXT) {
    StaticJsonDocument<768> doc;
    DeserializationError err = deserializeJson(doc, payload, length);
    if (err) return;

    const char* eventType = doc["type"] | "";
    if (strcmp(eventType, "rikuy.GestoHapticoSolicitado") == 0) {
      ejecutarGestoHaptico(doc["payload"].as<JsonObject>());
    } else if (strcmp(eventType, "affection_touch") == 0) {
      Serial.println("[KAYRA] Toque de cariño recibido 💚 -> Vibración suave");
      triggerVibrationPattern(2, 220, 160, intensidadPara("toque_calma"));
    } else if (strcmp(eventType, "care_request_updated") == 0) {
      triggerVibrationPattern(1, 150, 0);
    }
  }
}

// ======================= SETUP & LOOP =======================
void setup() {
  Serial.begin(115200);
  pinMode(PANIC_BUTTON_PIN, INPUT_PULLUP);
  pinMode(VIBRATION_MOTOR_PIN, OUTPUT);
  analogWrite(VIBRATION_MOTOR_PIN, 0);

  Wire.begin(I2C_SDA_PIN, I2C_SCL_PIN);
  initMPU6050();

  if (particleSensor.begin(Wire, I2C_SPEED_FAST)) {
    particleSensor.setup();
    particleSensor.setPulseAmplitudeRed(0x0A);
    particleSensor.setPulseAmplitudeGreen(0);
  } else {
    Serial.println("[RIKUY] MAX30102 no detectado, usando último pulso válido.");
  }

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long wifiStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - wifiStart < 10000UL) {
    delay(250);
  }

  idArranque = esp_random();
  configTime(0, 0, "pool.ntp.org", "time.google.com");  // hora UTC para recorded_at

  if (WiFi.status() == WL_CONNECTED) {
    String wsPath = String("/ws/") + CARRIER_ID;
    webSocket.begin(BACKEND_HOST, BACKEND_PORT, wsPath);
    webSocket.onEvent(onWebSocketEvent);
    webSocket.setReconnectInterval(5000);
  }

  // Confirmación háptica de encendido
  triggerVibrationPattern(1, 120, 0);
}

void loop() {
  webSocket.loop();
  readMAX30102Sample();

  // Caída: impacto fuerte + ventana de confirmación de 3 s en la pulsera.
  float accelG = readMPU6050AccelMagnitudeG();
  lastAccelG = accelG;
  if (accelG >= FALL_THRESHOLD_G) {
    float pico = accelG;
    if (confirmarCaida(accelG, pico)) {
      triggerVibrationPattern(3, 180, 120);
      registrarEventoCritico(false, true, pico);
    } else {
      Serial.println("[RIKUY] Impacto descartado: hubo movimiento después del golpe.");
    }
  }

  // Botón físico con antirrebote.
  if (digitalRead(PANIC_BUTTON_PIN) == LOW && millis() - lastButtonPressMs > 2000UL) {
    lastButtonPressMs = millis();
    triggerVibrationPattern(2, 250, 120);
    registrarEventoCritico(true, false, lastAccelG);
  }

  // Reintento de un evento crítico que no se pudo entregar.
  if (pendiente.activo && millis() - ultimoReintentoMs >= REINTENTO_CRITICO_MS) {
    intentarEventoCritico();
  }

  // Latido periódico para el WatchdogContinuidad (< 60 s).
  if (!pendiente.activo && millis() - lastTelemetryMs >= WATCHDOG_INTERVAL_MS) {
    lastTelemetryMs = millis();
    enviarTelemetria(nuevaLecturaId(), false, false, lastAccelG);
  }
}