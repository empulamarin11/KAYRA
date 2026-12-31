import { TIPO_ALERTA } from '../../domain/safety/valueObjects';

/** Segundos que tiene la Portadora para decir "Estoy bien" (pantalla 12 · Caída detectada). */
export const SEGUNDOS_CUENTA_REGRESIVA = 25;

export const REACCION = Object.freeze({ CUENTA_REGRESIVA: 'cuenta_regresiva', AVISO: 'aviso' });

/**
 * Caso de uso (Integrante 2): escucha las alertas de la cápsula y decide cómo reacciona la app.
 * - Portadora + caída → abre la cuenta regresiva para que confirme si está bien.
 * - Cuidadora + caída, pánico, zona de riesgo o sin señal → aviso para que actúe.
 * Cada alerta se atiende una sola vez aunque llegue repetida.
 */
export class VigilarAlertasRikuy {
  /** @param {{alertas: import('../ports/safetyPorts').AlertasRikuyPort}} dependencias */
  constructor({ alertas }) {
    if (!alertas) throw new Error('VigilarAlertasRikuy requiere el puerto de alertas.');
    this.alertas = alertas;
  }

  /** Regla de negocio pura: qué hacer ante una alerta según quién la recibe. */
  static reaccionPara(alerta, { rol, nombrePortadora = 'Camila' }) {
    const esPortadora = rol === 'carrier';
    if (alerta.tipo === TIPO_ALERTA.CAIDA) {
      return esPortadora
        ? { tipo: REACCION.CUENTA_REGRESIVA, segundos: SEGUNDOS_CUENTA_REGRESIVA }
        : { tipo: REACCION.AVISO, tono: 'coral', titulo: `Posible caída de ${nombrePortadora}`, mensaje: `Su pulsera detectó un impacto. ${nombrePortadora} tiene ${SEGUNDOS_CUENTA_REGRESIVA} s para responder antes del aviso de emergencia.` };
    }
    if (esPortadora) return null; // La Portadora ya vio el pánico, la zona o la señal en su pulsera.
    if (alerta.tipo === TIPO_ALERTA.CAIDA_CANCELADA) return { tipo: REACCION.AVISO, tono: 'emerald', titulo: `${nombrePortadora} está bien`, mensaje: 'Confirmó en su app que no fue una caída. La alerta se cerró.' };
    if (alerta.tipo === TIPO_ALERTA.PANICO) return { tipo: REACCION.AVISO, tono: 'coral', titulo: `${nombrePortadora} presionó el botón de ayuda`, mensaje: 'Llámala ahora o revisa su última ubicación.' };
    if (alerta.tipo === TIPO_ALERTA.GEOCERCA) return { tipo: REACCION.AVISO, tono: 'coral', titulo: `${nombrePortadora} entró a una zona peligrosa`, mensaje: alerta.zona ? `Zona: ${alerta.zona}. Revisa su ruta y contáctala.` : 'Revisa su ruta en el mapa y contáctala.' };
    if (alerta.tipo === TIPO_ALERTA.SIN_SENAL) return { tipo: REACCION.AVISO, tono: 'amber', titulo: `La pulsera de ${nombrePortadora} perdió señal`, mensaje: 'Verás su última ubicación conocida, no una posición en vivo.' };
    if (alerta.tipo === TIPO_ALERTA.SENAL_RESTAURADA) return { tipo: REACCION.AVISO, tono: 'emerald', titulo: 'Señal recuperada', mensaje: `La pulsera de ${nombrePortadora} volvió a conectarse.` };
    return null;
  }

  /**
   * @param {{usuarioId: string, rol: 'carrier'|'caregiver', nombrePortadora?: string, alReaccionar: (reaccion: object, alerta: object) => void}} entrada
   * @returns {() => void} Detiene la vigilancia.
   */
  iniciar({ usuarioId, rol, nombrePortadora, alReaccionar }) {
    const atendidas = new Set();
    return this.alertas.suscribir(usuarioId, (alerta) => {
      if (atendidas.has(alerta.alertaId)) return;
      atendidas.add(alerta.alertaId);
      const reaccion = VigilarAlertasRikuy.reaccionPara(alerta, { rol, nombrePortadora });
      if (reaccion) alReaccionar(reaccion, alerta);
    });
  }
}
