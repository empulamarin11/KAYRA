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
  'rikuy.AlertaCaidaCancelada': TIPO_ALERTA.CAIDA_CANCELADA,
});

// ============================================================ ACL
/** Traduce el sobre del WebSocket a una AlertaRikuy, o null si no es una alerta de Rikuy. */
export const alertaDesdeRikuy = (sobre) => {
  const tipo = TIPO_DESDE_EVENTO[sobre?.type];
  if (!tipo) return null;
  const carga = sobre.payload || {};
  const id = carga.alerta_id ?? `${tipo}-${carga.ocurrido_en ?? sobre.timestamp}`;
  return Object.freeze({
    tipo,
    // La cancelación comparte alerta_id con la caída: se distingue para que no se tome como repetida.
    alertaId: tipo === TIPO_ALERTA.CAIDA_CANCELADA ? `${id}:cancelada` : id,
    portadoraId: carga.portadora_id ?? sobre.carrier_id,
    ocurridaEn: carga.ocurrido_en ?? sobre.timestamp ?? null,
    zona: carga.nombre_geocerca ?? null,
    segundosSinLatido: carga.segundos_sin_latido ?? null,
  });
};

/** Cualquier evento "rikuy.*" significa que la cápsula cambió (nueva lectura, alerta o señal). */
export const avisoLecturaDesdeRikuy = (sobre) => {
  if (typeof sobre?.type !== 'string' || !sobre.type.startsWith('rikuy.')) return null;
  return Object.freeze({ portadoraId: sobre.payload?.portadora_id ?? sobre.carrier_id ?? null, evento: sobre.type.slice(6) });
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

  escucharLecturas(usuarioId, alLlegar) {
    if (!usuarioId) return () => {};
    const cliente = this.crearCliente((sobre) => {
      const aviso = avisoLecturaDesdeRikuy(sobre);
      if (aviso) alLlegar(aviso);
    });
    cliente.connect(usuarioId);
    return () => cliente.disconnect(true);
  }
}
