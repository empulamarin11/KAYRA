/**
 * Adaptador en vivo de las alertas Rikuy (Integrante 2). Implementa AlertasRikuyPort con el
 * WebSocket del backend (/ws/{id}), que publica cada evento como "rikuy.<Evento>".
 * Incluye su ACL: la app recibe AlertaRikuy del dominio, nunca el sobre JSON del servidor.
 */
import { AlertasRikuyPort } from '../../application/ports/safetyPorts';
import { TIPO_ALERTA } from '../../domain/safety/valueObjects';
import { kayraApi, KayraWebSocketClient } from './kayraApiClient';

const TIPO_DESDE_EVENTO = Object.freeze({
  'rikuy.AlertaCaidaDetectada': TIPO_ALERTA.CAIDA,
  'rikuy.BotonPanicoActivado': TIPO_ALERTA.PANICO,
  'rikuy.AlertaGeocercaActivada': TIPO_ALERTA.GEOCERCA,
  'rikuy.WatchdogExpirado': TIPO_ALERTA.SIN_SENAL,
  'rikuy.WatchdogRestaurado': TIPO_ALERTA.SENAL_RESTAURADA,
});

// ============================================================ ACL
/** Traduce el sobre del WebSocket a una AlertaRikuy, o null si no es una alerta de Rikuy. */
export const alertaDesdeRikuy = (sobre) => {
  const tipo = TIPO_DESDE_EVENTO[sobre?.type];
  if (!tipo) return null;
  const carga = sobre.payload || {};
  return Object.freeze({
    tipo,
    alertaId: carga.alerta_id ?? `${tipo}-${carga.ocurrido_en ?? sobre.timestamp}`,
    portadoraId: carga.portadora_id ?? sobre.carrier_id,
    ocurridaEn: carga.ocurrido_en ?? sobre.timestamp ?? null,
    zona: carga.nombre_geocerca ?? null,
    segundosSinLatido: carga.segundos_sin_latido ?? null,
  });
};

// ============================================================ adaptador
export class RikuyAlertasWebSocket extends AlertasRikuyPort {
  /** @param {{crearCliente?: (alEvento: Function) => {connect: Function, disconnect: Function}}} dependencias */
  constructor({ crearCliente = (alEvento) => new KayraWebSocketClient(kayraApi.getBaseUrl(), alEvento, () => {}) } = {}) {
    super();
    this.crearCliente = crearCliente;
  }

  suscribir(usuarioId, alRecibir) {
    if (!usuarioId) return () => {};
    const cliente = this.crearCliente((sobre) => {
      const alerta = alertaDesdeRikuy(sobre);
      if (alerta) alRecibir(alerta);
    });
    cliente.connect(usuarioId);
    return () => cliente.disconnect(true);
  }
}
