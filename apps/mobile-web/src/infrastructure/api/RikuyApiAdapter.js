/**
 * Cliente API de Rikuy (Integrante 2). Implementa RikuyRepositoryPort contra el backend /rikuy.
 * Incluye su ACL: traduce el JSON del backend (y el snapshot heredado del store) a entidades y
 * objetos de valor del dominio. Ningún DTO de transporte sale de este archivo hacia la aplicación.
 */

import { kayraApi } from './kayraApiClient';
import { RikuyRepositoryPort } from '../../application/ports/safetyPorts';
import { Geocerca } from '../../domain/safety/entities';
import {
  crearCoordenadaGPS,
  crearEstadoContinuidad,
  ESTADO_CONTINUIDAD,
  NIVEL_RIESGO,
  ORIGEN_UBICACION,
} from '../../domain/safety/valueObjects';

// ============================================================ ACL · backend /rikuy
export const coordenadaDesdeRikuy = (json) => (json
  ? crearCoordenadaGPS({ latitud: json.latitud, longitud: json.longitud, etiqueta: json.etiqueta ?? '', origen: json.origen })
  : null);

const lecturaDesdeRikuy = (json) => Object.freeze({ valor: json?.valor ?? null, estado: json?.estado ?? 'ausente' });

export const capsulaDesdeRikuy = (json) => {
  const sensores = json.sensores;
  return Object.freeze({
    capsulaId: json.capsula_id,
    portadoraId: json.portadora_id,
    posicion: coordenadaDesdeRikuy(sensores?.coordenada),
    sensores: sensores
      ? Object.freeze({
        registradaEn: sensores.registrada_en,
        frecuenciaCardiaca: lecturaDesdeRikuy(sensores.frecuencia_cardiaca),
        spo2: lecturaDesdeRikuy(sensores.spo2),
        bateria: lecturaDesdeRikuy(sensores.bateria),
      })
      : null,
    continuidad: crearEstadoContinuidad({
      estado: json.continuidad?.estado,
      ultimoLatidoEn: json.continuidad?.ultimo_latido_en ?? null,
      ultimaCoordenadaConocida: json.continuidad?.ultima_coordenada_conocida ?? null,
      umbralSegundos: json.continuidad?.umbral_segundos ?? 60,
    }),
    alertasAbiertas: Object.freeze((json.alertas_abiertas || []).map((a) => Object.freeze({ id: a.id, tipo: a.tipo, severidad: a.severidad }))),
    fuente: 'rikuy',
  });
};

export const geocercaDesdeRikuy = (json) => new Geocerca({
  identificador: json.id,
  nombre: json.nombre,
  centro: { latitud: json.centro.latitud, longitud: json.centro.longitud, etiqueta: json.nombre, origen: ORIGEN_UBICACION.RESPALDO_CONFIGURADO },
  radioMetros: json.radio_metros,
  nivelRiesgo: json.nivel_riesgo,
});

// ===================================================== ACL · snapshot heredado (demo)
const RIESGO_DESDE_SNAPSHOT = Object.freeze({ safe: NIVEL_RIESGO.SEGURA, dangerous: NIVEL_RIESGO.PELIGROSA });

export const capsulaDesdeSnapshot = (snapshot) => {
  if (!snapshot?.telemetry) return null;
  const t = snapshot.telemetry;
  const w = snapshot.watchdog || {};
  const ultima = w.last_location;
  return Object.freeze({
    capsulaId: snapshot.carrier?.unique_id ?? null,
    portadoraId: snapshot.carrier?.unique_id ?? null,
    // El snapshot demo trae una coordenada fija: se marca como desconocida, nunca como GPS en vivo.
    posicion: crearCoordenadaGPS({ latitud: t.latitude, longitud: t.longitude, etiqueta: t.location_label ?? '', origen: ORIGEN_UBICACION.DESCONOCIDO }),
    sensores: null,
    continuidad: crearEstadoContinuidad({
      estado: w.status === 'signal_lost' ? ESTADO_CONTINUIDAD.EXPIRADO : ESTADO_CONTINUIDAD.EN_LINEA,
      ultimoLatidoEn: null,
      ultimaCoordenadaConocida: ultima ? { latitud: ultima.latitude, longitud: ultima.longitude, etiqueta: ultima.label ?? '', origen: ORIGEN_UBICACION.DESCONOCIDO } : null,
    }),
    alertasAbiertas: Object.freeze([]),
    fuente: 'demo',
  });
};

export const geocercaDesdeSnapshot = (zona) => new Geocerca({
  identificador: zona.zone_id,
  nombre: zona.name,
  centro: { latitud: zona.latitude, longitud: zona.longitude, etiqueta: zona.name, origen: ORIGEN_UBICACION.RESPALDO_CONFIGURADO },
  radioMetros: zona.radius_meters,
  nivelRiesgo: RIESGO_DESDE_SNAPSHOT[zona.risk_level] ?? NIVEL_RIESGO.PRECAUCION,
});

// ======================================================== ACL · salida a /rikuy
/** Traduce una LecturaCapsula del dominio al JSON que envía el firmware ESP32-C3. */
export const lecturaARikuy = (lectura) => ({
  carrier_id: lectura.portadoraId,
  reading_id: lectura.lecturaId,
  recorded_at: lectura.registradaEn,
  heart_rate_bpm: lectura.frecuenciaCardiaca ?? null,
  spo2_percent: lectura.spo2 ?? null,
  spo2_validated: false,
  battery_percent: lectura.bateria ?? null,
  latitude: lectura.coordenada?.latitud ?? null,
  longitude: lectura.coordenada?.longitud ?? null,
  location_source: lectura.coordenada?.origen ?? ORIGEN_UBICACION.DESCONOCIDO,
  location_accuracy_m: Number.isFinite(lectura.precisionMetros) ? lectura.precisionMetros : null,
  accel_magnitude_g: lectura.aceleracionG ?? null,
  fall_confirmed: Boolean(lectura.caidaConfirmada),
  panic_button_pressed: Boolean(lectura.panico),
});

// ============================================================== adaptador
const esNoEncontrado = (error) => /^HTTP 404/.test(String(error?.message ?? ''));
const esErrorDeRed = (error) => error?.name === 'AbortError' || !/^HTTP \d{3}/.test(String(error?.message ?? ''));

export class RikuyApiAdapter extends RikuyRepositoryPort {
  /**
   * @param {{apiClient?: object, obtenerSnapshotRespaldo?: () => object|null}} dependencias
   * obtenerSnapshotRespaldo se usa sólo para leer mientras /rikuy no esté publicado o no haya red.
   */
  constructor({ apiClient = kayraApi, obtenerSnapshotRespaldo = () => null } = {}) {
    super();
    this.apiClient = apiClient;
    this.obtenerSnapshotRespaldo = obtenerSnapshotRespaldo;
  }

  async obtenerEstadoCapsula(capsulaId) {
    try {
      return capsulaDesdeRikuy(await this.apiClient.request(`/rikuy/capsulas/${encodeURIComponent(capsulaId)}`));
    } catch (error) {
      if (esNoEncontrado(error) || esErrorDeRed(error)) return capsulaDesdeSnapshot(this.obtenerSnapshotRespaldo());
      throw error;
    }
  }

  async listarGeocercas(portadoraId) {
    try {
      const zonas = await this.apiClient.request(`/rikuy/geocercas/${encodeURIComponent(portadoraId)}`);
      if (zonas.length > 0) return zonas.map(geocercaDesdeRikuy);
    } catch (error) {
      if (!esNoEncontrado(error) && !esErrorDeRed(error)) throw error;
    }
    // Sin geocercas configuradas en /rikuy todavía: se muestran las del snapshot demo.
    return (this.obtenerSnapshotRespaldo()?.geofences || []).map(geocercaDesdeSnapshot);
  }

  async buscarPortadoraVinculada(cuidadoraId) {
    try {
      const vinculos = await this.apiClient.request('/api/linking/links', { headers: { 'X-User-Id': cuidadoraId } });
      // ACL: de la lista de vínculos sólo interesa a quién cuida esta persona.
      const lista = Array.isArray(vinculos) ? vinculos : (vinculos?.links ?? []);
      const cuidado = lista.find((v) => v.role === 'caregiver' && v.status === 'ACTIVE' && v.peer_user_id);
      return cuidado ? Object.freeze({ id: String(cuidado.peer_user_id), nombre: cuidado.peer_name || '' }) : null;
    } catch {
      return null; // cuenta demo (FAM-…) o sin red: se usa la Portadora de respaldo
    }
  }

  async cancelarCaida(capsulaId) {
    try {
      const json = await this.apiClient.request(`/rikuy/capsulas/${encodeURIComponent(capsulaId)}/caida/cancelar`, { method: 'POST' });
      return Object.freeze({ cancelada: Boolean(json.cancelada), alertaId: json.alerta_id ?? null });
    } catch (error) {
      // Sin cápsula registrada o sin red: la pantalla igual se cierra; no hay alerta que cerrar en Rikuy.
      if (esNoEncontrado(error) || esErrorDeRed(error)) return Object.freeze({ cancelada: false, alertaId: null });
      throw error;
    }
  }

  async registrarLectura(lectura) {
    try {
      await this.apiClient.request('/rikuy/telemetria', { method: 'POST', body: JSON.stringify(lecturaARikuy(lectura)) });
      return Object.freeze({ enviado: true, lecturaId: lectura.lecturaId });
    } catch (error) {
      // Sin /rikuy publicado o sin red: la demo local sigue funcionando sin backend.
      if (esNoEncontrado(error) || esErrorDeRed(error)) return Object.freeze({ enviado: false, lecturaId: lectura.lecturaId });
      throw error;
    }
  }
}
