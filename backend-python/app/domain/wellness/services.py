from __future__ import annotations

import numpy as np

from app.domain.wellness.entities import (
    DailyWellnessSample,
    KawsayBaseline,
    SupportChannel,
    WellnessDeviationReport,
)


class WellnessDomainService:
    """
    NumPy-powered 7-day KawsayBaseline computation and cosine similarity + Z-score deviation engine.
    Designed so the vector representation maps cleanly to pgvector in future PostgreSQL migration.
    """

    @staticmethod
    def build_baseline(carrier_id: str, samples: list[DailyWellnessSample]) -> KawsayBaseline:
        if not samples:
            raise ValueError("At least one daily sample is required to build KawsayBaseline.")

        sleep_arr = np.array([s.sleep_hours for s in samples], dtype=np.float64)
        hr_arr = np.array([s.resting_hr_bpm for s in samples], dtype=np.float64)
        mob_arr = np.array([s.mobility_score for s in samples], dtype=np.float64)

        # Avoid zero std-dev so Z-score division stays numerically safe
        sleep_std = float(max(np.std(sleep_arr), 0.35))
        hr_std = float(max(np.std(hr_arr), 3.0))
        mob_std = float(max(np.std(mob_arr), 6.0))

        return KawsayBaseline(
            carrier_id=carrier_id,
            samples=samples,
            sleep_mean=float(np.mean(sleep_arr)),
            sleep_std=sleep_std,
            hr_mean=float(np.mean(hr_arr)),
            hr_std=hr_std,
            mobility_mean=float(np.mean(mob_arr)),
            mobility_std=mob_std,
        )

    @staticmethod
    def evaluate_deviation(
        baseline: KawsayBaseline,
        sleep_hours: float,
        resting_hr_bpm: float,
        mobility_score: float,
    ) -> WellnessDeviationReport:
        baseline_vec = np.array(
            [baseline.sleep_mean, baseline.hr_mean, baseline.mobility_mean],
            dtype=np.float64,
        )
        current_vec = np.array(
            [sleep_hours, resting_hr_bpm, mobility_score],
            dtype=np.float64,
        )

        # Normalized unit vectors for cosine similarity
        norm_base = float(np.linalg.norm(baseline_vec))
        norm_curr = float(np.linalg.norm(current_vec))
        if norm_base == 0.0 or norm_curr == 0.0:
            cosine_sim = 1.0
        else:
            cosine_sim = float(np.dot(baseline_vec, current_vec) / (norm_base * norm_curr))
            cosine_sim = float(np.clip(cosine_sim, -1.0, 1.0))

        z_sleep = float((sleep_hours - baseline.sleep_mean) / baseline.sleep_std)
        z_hr = float((resting_hr_bpm - baseline.hr_mean) / baseline.hr_std)
        z_mob = float((mobility_score - baseline.mobility_mean) / baseline.mobility_std)

        # Composite magnitude combining Z-scores and cosine distance
        z_norm = float(np.linalg.norm(np.array([z_sleep, z_hr, z_mob], dtype=np.float64)))
        cosine_distance = 1.0 - cosine_sim
        composite = float(round(z_norm + (cosine_distance * 12.0), 2))

        if z_norm >= 2.8 or (z_sleep <= -2.0 and z_mob <= -2.0):
            status = "significant_deviation"
            headline = "Desviación KAWSAY 48h: Insomnio y aislamiento detectados"
            recommendation = (
                "Patrón sostenido fuera de la línea base de 7 días. "
                "Se sugiere conversación afectiva con Mamá Elena y apoyo profesional en Línea 171 (Opción 6)."
            )
            channel = SupportChannel.LINE_171_OP6
        elif z_norm >= 1.5:
            status = "mild_shift"
            headline = "Variación leve respecto a tu ritmo habitual"
            recommendation = (
                "Tu descanso o actividad varió un poco hoy. Prueba 3 minutos de respiración guiada."
            )
            channel = SupportChannel.FAMILY_CHECKIN
        else:
            status = "stable"
            headline = "Ritmo personal KAWSAY en equilibrio"
            recommendation = (
                f"Sueño promedio {baseline.sleep_mean:.1f}h y pulso en reposo {baseline.hr_mean:.0f} lpm estables."
            )
            channel = SupportChannel.NONE

        return WellnessDeviationReport(
            carrier_id=baseline.carrier_id,
            cosine_similarity=round(cosine_sim, 4),
            z_score_sleep=round(z_sleep, 2),
            z_score_hr=round(z_hr, 2),
            z_score_mobility=round(z_mob, 2),
            composite_deviation_score=composite,
            status=status,
            headline=headline,
            recommendation=recommendation,
            suggested_channel=channel,
            latest_sleep_hours=round(sleep_hours, 1),
            latest_resting_hr=round(resting_hr_bpm, 1),
            latest_mobility_score=round(mobility_score, 1),
        )


class CalculadorCalma:
    """Reglas puras de recompensa positiva del contexto Kawsay."""

    @staticmethod
    def puntos_por_actividad(check_in: bool = False, rutina_completada: bool = False) -> int:
        return (20 if check_in else 0) + (40 if rutina_completada else 0)

    @staticmethod
    def completar_rutina(perfil: "PerfilBienestar", rutina: "RutinaRespiracion") -> int:
        rutina.completada = True
        perfil.sumar_puntos_calma(40)
        return perfil.puntos_calma
