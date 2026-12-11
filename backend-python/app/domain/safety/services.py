from __future__ import annotations

from datetime import datetime, timezone
import math
import uuid

from app.domain.safety.entities import (
    AlertSeverity,
    GeoCoordinate,
    GeofenceRiskLevel,
    GeofenceZone,
    HeartbeatWatchdog,
    SafetyAlert,
    TelemetryReading,
    WatchdogStatus,
)


class SafetyDomainService:
    """Pure domain rules for geofences, MPU-6050 fall detection, and 60s HeartbeatWatchdog."""

    FALL_ACCELERATION_THRESHOLD_G = 2.6

    @staticmethod
    def haversine_meters(a: GeoCoordinate, b: GeoCoordinate) -> float:
        earth_radius_m = 6_371_000.0
        lat1, lon1 = math.radians(a.latitude), math.radians(a.longitude)
        lat2, lon2 = math.radians(b.latitude), math.radians(b.longitude)
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        h = (
            math.sin(dlat / 2) ** 2
            + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
        )
        return 2 * earth_radius_m * math.asin(min(1.0, math.sqrt(h)))

    @classmethod
    def evaluate_geofences(
        cls,
        location: GeoCoordinate,
        zones: list[GeofenceZone],
    ) -> tuple[GeofenceRiskLevel, GeofenceZone | None]:
        matched_zone: GeofenceZone | None = None
        highest_risk = GeofenceRiskLevel.CAUTION

        for zone in zones:
            dist = cls.haversine_meters(location, zone.center)
            if dist <= zone.radius_meters:
                if zone.risk_level == GeofenceRiskLevel.DANGEROUS:
                    return GeofenceRiskLevel.DANGEROUS, zone
                if zone.risk_level == GeofenceRiskLevel.SAFE and matched_zone is None:
                    highest_risk = GeofenceRiskLevel.SAFE
                    matched_zone = zone
                elif zone.risk_level == GeofenceRiskLevel.CAUTION:
                    highest_risk = GeofenceRiskLevel.CAUTION
                    matched_zone = zone

        return highest_risk, matched_zone

    @classmethod
    def evaluate_telemetry(
        cls,
        reading: TelemetryReading,
        zones: list[GeofenceZone],
    ) -> list[SafetyAlert]:
        alerts: list[SafetyAlert] = []

        if reading.fall_detected or reading.accel_magnitude_g >= cls.FALL_ACCELERATION_THRESHOLD_G:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-{uuid.uuid4().hex[:8].upper()}",
                    carrier_id=reading.carrier_id,
                    alert_type="fall_detected",
                    severity=AlertSeverity.CRITICAL,
                    title="Posible caída detectada (MPU-6050)",
                    description=(
                        f"Impacto de {reading.accel_magnitude_g:.1f}G registrado. "
                        "Cuenta regresiva de 25s antes de alertar a Mamá Elena y ECU 911."
                    ),
                    location=reading.location,
                    requires_countdown_seconds=25,
                )
            )

        if reading.panic_button_pressed:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-{uuid.uuid4().hex[:8].upper()}",
                    carrier_id=reading.carrier_id,
                    alert_type="panic_button",
                    severity=AlertSeverity.CRITICAL,
                    title="Botón físico RIKUY presionado",
                    description="Activación inmediata desde la cápsula ESP32-C3.",
                    location=reading.location,
                    requires_countdown_seconds=0,
                )
            )

        risk_level, zone = cls.evaluate_geofences(reading.location, zones)
        if risk_level == GeofenceRiskLevel.DANGEROUS and zone is not None:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-{uuid.uuid4().hex[:8].upper()}",
                    carrier_id=reading.carrier_id,
                    alert_type="danger_zone",
                    severity=AlertSeverity.WARNING,
                    title=f"Ingreso a sector de precaución: {zone.name}",
                    description=(
                        f"Se detectó ingreso al perímetro de {zone.name}. "
                        "Monitoreo continuo reforzado cada 15s."
                    ),
                    location=reading.location,
                )
            )

        return alerts

    @staticmethod
    def evaluate_watchdog(
        watchdog: HeartbeatWatchdog,
        now: datetime | None = None,
        force_lost: bool = False,
    ) -> SafetyAlert | None:
        elapsed = watchdog.seconds_since_last_beat(now)
        if force_lost or elapsed > watchdog.timeout_seconds:
            watchdog.status = WatchdogStatus.SIGNAL_LOST
            watchdog.sms_fallback_sent = True
            loc_label = watchdog.last_known_location.label or (
                f"{watchdog.last_known_location.latitude:.4f}, "
                f"{watchdog.last_known_location.longitude:.4f}"
            )
            watchdog.sms_fallback_message = (
                f"[KAYRA SMS Respaldo] Sin señal de {watchdog.carrier_id} > 60s. "
                f"Última ubicación: {loc_label}. Bat: {watchdog.battery_percent}%."
            )
            return SafetyAlert(
                alert_id=f"WDG-{uuid.uuid4().hex[:8].upper()}",
                carrier_id=watchdog.carrier_id,
                alert_type="watchdog_lost",
                severity=AlertSeverity.WARNING,
                title="Watchdog 60s: Señal interrumpida",
                description=watchdog.sms_fallback_message,
                location=watchdog.last_known_location,
            )

        watchdog.status = WatchdogStatus.ONLINE
        watchdog.sms_fallback_sent = False
        watchdog.sms_fallback_message = None
        return None


class EvaluadorWatchdog:
    """Servicio puro para decidir continuidad sobre el agregado Rikuy."""

    @staticmethod
    def evaluar(capsula: "CapsulaIoT", ahora: datetime | None = None) -> bool:
        return capsula.watchdog_activado(ahora)
