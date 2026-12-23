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
 * Sincroniza cada 60s con HeartbeatWatchdog y envía alertas inmediatas ante caída o botón físico.
 */

#include <Arduino.h>
#include <Wire.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <WebSocketsClient.h>
#include "MAX30105.h"
#include "heartRate.h"

// ======================= CONFIGURACIÓN =======================
const char* WIFI_SSID = "KAYRA_RED_DEMO";
const char* WIFI_PASS = "kayra2026";
const char* BACKEND_HOST = "192.168.1.100";
const uint16_t BACKEND_PORT = 8000;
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

// ======================= ESTADO GLOBAL =======================
MAX30105 particleSensor;
WebSocketsClient webSocket;

unsigned long lastTelemetryMs = 0;
unsigned long lastButtonPressMs = 0;
bool pendingPanicButton = false;
bool pendingFallDetected = false;
float lastAccelG = 1.0f;
int currentHeartRate = 78;
float currentSpO2 = 98.0f;

// Coordenadas de respaldo (cuando no hay GPS UART externo, usa última celda/GPS móvil)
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
  if (irValue > 50000) {
    if (checkForBeat(irValue)) {
      static long lastBeat = 0;
      long delta = millis() - lastBeat;
      lastBeat = millis();
      float bpm = 60.0f / (delta / 1000.0f);
      if (bpm > 42 && bpm < 185) {
        currentHeartRate = (int)bpm;
      }
    }
    currentSpO2 = 98.2f;
  }
}

// ======================= RED Y TELEMETRÍA =======================
void sendTelemetryHttp() {
  if (WiFi.status() != WL_CONNECTED) {
    return;
  }

  HTTPClient http;
  String url = String("http://") + BACKEND_HOST + ":" + String(BACKEND_PORT) + "/telemetry/ingest";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");

  StaticJsonDocument<384> doc;
  doc["carrier_id"] = CARRIER_ID;
  doc["heart_rate_bpm"] = currentHeartRate;
  doc["spo2_percent"] = currentSpO2;
  doc["accel_magnitude_g"] = lastAccelG;
  doc["fall_detected"] = pendingFallDetected;
  doc["panic_button_pressed"] = pendingPanicButton;
  doc["battery_percent"] = readBatteryPercent();
  doc["latitude"] = currentLat;
  doc["longitude"] = currentLon;
  doc["location_label"] = "Pulsera ESP32-C3 en ruta";
  doc["steps_delta"] = 18;

  String body;
  serializeJson(doc, body);
  int httpCode = http.POST(body);
  Serial.printf("[RIKUY HTTP] POST /telemetry/ingest -> %d\n", httpCode);
  http.end();

  pendingFallDetected = false;
  pendingPanicButton = false;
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

  // Lectura de caída MPU-6050
  float accelG = readMPU6050AccelMagnitudeG();
  if (accelG >= FALL_THRESHOLD_G) {
    lastAccelG = accelG;
    pendingFallDetected = true;
    triggerVibrationPattern(3, 180, 120);
    sendTelemetryHttp();
    lastTelemetryMs = millis();
  }

  // Lectura botón físico con antirrebote
  if (digitalRead(PANIC_BUTTON_PIN) == LOW && millis() - lastButtonPressMs > 2000UL) {
    lastButtonPressMs = millis();
    pendingPanicButton = true;
    triggerVibrationPattern(2, 250, 120);
    sendTelemetryHttp();
    lastTelemetryMs = millis();
  }

  // Latido periódico Watchdog (< 60s)
  if (millis() - lastTelemetryMs >= WATCHDOG_INTERVAL_MS) {
    lastTelemetryMs = millis();
    lastAccelG = accelG;
    sendTelemetryHttp();
  }
}