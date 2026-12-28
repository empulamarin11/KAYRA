/**
 * Proyección del mapa vectorial: convierte coordenadas GPS en puntos del lienzo y viceversa.
 * El encuadre se ajusta a las geocercas y a la Portadora, en cualquier ciudad.
 */
const METROS_POR_GRADO = 111320;
const RADIO_MINIMO_VISTA = 600;

/**
 * @param {{puntos: Array<{latitude: number, longitude: number, radius_meters?: number}>, ancho: number, alto: number, margen?: number}} datos
 */
export const crearProyeccion = ({ puntos, ancho, alto, margen = 24 }) => {
    const latitudes = puntos.map((p) => p.latitude);
    const longitudes = puntos.map((p) => p.longitude);
    const centroLat = (Math.min(...latitudes) + Math.max(...latitudes)) / 2;
    const centroLon = (Math.min(...longitudes) + Math.max(...longitudes)) / 2;
    const metrosPorGradoLon = METROS_POR_GRADO * Math.max(0.01, Math.cos((centroLat * Math.PI) / 180));
    let mitadX = RADIO_MINIMO_VISTA;
    let mitadY = RADIO_MINIMO_VISTA;
    puntos.forEach((p) => {
        const radio = p.radius_meters || 0;
        mitadX = Math.max(mitadX, Math.abs(p.longitude - centroLon) * metrosPorGradoLon + radio);
        mitadY = Math.max(mitadY, Math.abs(p.latitude - centroLat) * METROS_POR_GRADO + radio);
    });
    const pixelesPorMetro = Math.min((ancho / 2 - margen) / mitadX, (alto / 2 - margen) / mitadY);
    return {
        pixelesPorMetro,
        aPunto: (latitude, longitude) => ({
            x: ancho / 2 + (longitude - centroLon) * metrosPorGradoLon * pixelesPorMetro,
            y: alto / 2 - (latitude - centroLat) * METROS_POR_GRADO * pixelesPorMetro,
        }),
        aCoordenada: (x, y) => ({
            latitude: centroLat + (alto / 2 - y) / pixelesPorMetro / METROS_POR_GRADO,
            longitude: centroLon + (x - ancho / 2) / pixelesPorMetro / metrosPorGradoLon,
        }),
    };
};
