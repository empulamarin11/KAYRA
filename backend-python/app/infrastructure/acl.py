"""Anti-Corruption Layer de contratos de transporte y hardware para el dominio."""
from app.domain.safety.lenguaje import CoordenadaGPS, TelemetriaBiometrica


def traducir_lectura_esp32(lectura: dict) -> TelemetriaBiometrica:
    """Traduce payloads ESP32-C3/MAX30102/MPU-6050 al lenguaje Rikuy."""
    coordenada = CoordenadaGPS(
        latitud=float(lectura.get("latitude", lectura.get("latitud"))),
        longitud=float(lectura.get("longitude", lectura.get("longitud"))),
        etiqueta=str(lectura.get("location_label", lectura.get("etiqueta", ""))),
    )
    return TelemetriaBiometrica(
        frecuencia_cardiaca=int(lectura.get("heart_rate_bpm", lectura.get("pulso"))),
        spo2=float(lectura.get("spo2_percent", lectura.get("saturacion"))),
        bateria=float(lectura.get("battery_percent", lectura.get("bateria"))),
        coordenada=coordenada,
    )
