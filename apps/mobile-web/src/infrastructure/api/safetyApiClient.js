/**
 * Cliente del módulo 5: geocercas (/safety/geofences) y contactos de apoyo (/support/contacts).
 * Incluye su ACL: las pantallas reciben las geocercas con la misma forma que usa InteractiveGeoMap.
 */
import { kayraApi } from './kayraApiClient.js';

const RIESGO_A_PANTALLA = Object.freeze({ segura: 'safe', precaucion: 'caution', peligrosa: 'dangerous' });
const RIESGO_A_API = Object.freeze({ safe: 'segura', caution: 'precaucion', dangerous: 'peligrosa' });

export const geocercaDesdeApi = (json) => ({
    zone_id: json.id,
    name: json.nombre,
    latitude: json.centro.latitud,
    longitude: json.centro.longitud,
    radius_meters: json.radio_metros,
    risk_level: RIESGO_A_PANTALLA[json.nivel_riesgo] || 'caution',
    guardada: true,
});

/** El identificador sólo viaja si el servidor ya conoce la geocerca; las de demostración se crean. */
export const geocercaHaciaApi = (zona) => ({
    ...(zona.guardada ? { id: zona.zone_id } : {}),
    nombre: zona.name,
    latitud: zona.latitude,
    longitud: zona.longitude,
    radio_metros: zona.radius_meters,
    nivel_riesgo: RIESGO_A_API[zona.risk_level] || 'precaucion',
});

/** La misma geocerca con la forma que usa el mapa de "Mi ruta segura". */
export const geocercaParaRuta = (zona) => ({
    identificador: zona.zone_id,
    nombre: zona.name,
    centro: { latitud: zona.latitude, longitud: zona.longitude },
    radioMetros: zona.radius_meters,
    nivelRiesgo: RIESGO_A_API[zona.risk_level] || 'precaucion',
});

/** Traduce un fallo de red o del servidor a un mensaje que la persona pueda entender. */
export const mensajeDeError = (error) => {
    const coincidencia = /^HTTP (\d{3}): ([\s\S]*)$/.exec(String(error?.message ?? ''));
    if (!coincidencia)
        return 'No hay conexión con el servidor. Los cambios no se guardaron.';
    const [, estado, cuerpo] = coincidencia;
    let detalle = null;
    try {
        detalle = JSON.parse(cuerpo).detail;
    }
    catch {
        // El cuerpo no es JSON: se usa el mensaje general.
    }
    if (estado === '404' && detalle === 'Not Found')
        return 'El servidor todavía no tiene activada esta función.';
    if (typeof detalle === 'string')
        return detalle;
    if (estado === '422')
        return 'Revisa los datos: hay un valor que no es válido.';
    return 'El servidor no pudo completar la acción. Inténtalo de nuevo.';
};

export class SafetyApiClient {
    constructor(apiClient = kayraApi) {
        this.apiClient = apiClient;
    }
    async listarGeocercas(portadoraId) {
        const datos = await this.apiClient.request(`/safety/geofences/${encodeURIComponent(portadoraId)}`);
        return { configurada: datos.configurada, zonas: datos.geocercas.map(geocercaDesdeApi) };
    }
    async guardarGeocercas(portadoraId, zonas) {
        const datos = await this.apiClient.request(`/safety/geofences/${encodeURIComponent(portadoraId)}`, {
            method: 'PUT',
            body: JSON.stringify({ geocercas: zonas.map(geocercaHaciaApi) }),
        });
        return datos.geocercas.map(geocercaDesdeApi);
    }
    async listarContactos(portadoraId) {
        const datos = await this.apiClient.request(`/support/contacts/${encodeURIComponent(portadoraId)}`);
        return datos.contactos;
    }
    guardarContacto(portadoraId, { id, nombre, relacion, telefono }) {
        const base = `/support/contacts/${encodeURIComponent(portadoraId)}`;
        return this.apiClient.request(id ? `${base}/${encodeURIComponent(id)}` : base, {
            method: id ? 'PUT' : 'POST',
            body: JSON.stringify({ nombre, relacion, telefono }),
        });
    }
    eliminarContacto(portadoraId, contactoId) {
        return this.apiClient.request(`/support/contacts/${encodeURIComponent(portadoraId)}/${encodeURIComponent(contactoId)}`, {
            method: 'DELETE',
        });
    }
}

export const safetyApi = new SafetyApiClient();
