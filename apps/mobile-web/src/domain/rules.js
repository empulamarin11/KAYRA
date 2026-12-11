export const CONSTANTES_DOMINIO_KAYRA = {
    FALL_THRESHOLD_G: 2.6,
    WATCHDOG_TIMEOUT_SECONDS: 60,
    CHECKIN_POINTS: 20,
    BREATHING_POINTS: 40,
    WEEKLY_CHEST_GOAL: 300,
    ONBOARDING_WELCOME_POINTS: 100,
    ECU_911_NUMBER: '911',
    LINEA_171_OP6_LABEL: 'Línea 171 · Opción 6 (Apoyo Psicológico MSP)',
};
export function calcularDistanciaHaversine(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
export function evaluarRiesgoGeocerca(lat, lon, zones) {
    for (const z of zones) {
        const dist = calcularDistanciaHaversine(lat, lon, z.latitude, z.longitude);
        if (dist <= z.radius_meters && z.risk_level === 'dangerous') {
            return { risk: 'dangerous', zoneName: z.name };
        }
    }
    for (const z of zones) {
        const dist = calcularDistanciaHaversine(lat, lon, z.latitude, z.longitude);
        if (dist <= z.radius_meters && z.risk_level === 'safe') {
            return { risk: 'safe', zoneName: z.name };
        }
    }
    return { risk: 'caution', zoneName: 'Sector en tránsito' };
}
export function aplicarPuntosPositivosCalma(profile, delta, unlockBadgeId) {
    const safeDelta = Math.max(0, delta);
    const nextPoints = profile.calm_points + safeDelta;
    const wasUnlocked = profile.chest_unlocked;
    const nowUnlocked = wasUnlocked || nextPoints >= profile.weekly_goal;
    return {
        updated: {
            ...profile,
            calm_points: nextPoints,
            chest_unlocked: nowUnlocked,
            badges: profile.badges.map((b) => b.badge_id === unlockBadgeId ? { ...b, unlocked: true } : b),
        },
        chestJustUnlocked: !wasUnlocked && nowUnlocked,
    };
}
export function consentimientoActivo(consent) {
    return consent.share_realtime_location || consent.share_biometrics_and_kawsay;
}
export function crearDesviacionKawsayOffline48h() {
    return {
        sleep_mean_hours: 7.4,
        hr_mean_bpm: 74,
        cosine_similarity: 0.784,
        status: 'significant_deviation',
        headline: 'Desviación KAWSAY 48h: Insomnio y aislamiento detectados',
        recommendation: 'Sueño descendió a 3.8h y movilidad bajó -71% respecto a tu línea base de 7 días. Se sugiere apoyo afectivo con Mamá Elena y Línea 171 (Opción 6).',
        suggested_channel: 'linea_171_op6',
    };
}
