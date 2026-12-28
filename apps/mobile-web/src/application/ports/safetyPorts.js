/**
 * Puertos de salida del contexto safety / Rikuy.
 * Los casos de uso dependen de estos contratos; RikuyApiAdapter los implementa en infraestructura.
 */

const noImplementado = (puerto, metodo) => {
  throw new Error(`${puerto}.${metodo} debe implementarse en infraestructura.`);
};

export class RikuyRepositoryPort {
  /** Estado de la cápsula: posición, sensores y continuidad. null si aún no envió telemetría. */
  async obtenerEstadoCapsula() { noImplementado('RikuyRepositoryPort', 'obtenerEstadoCapsula'); }

  /** Geocercas activas de una Portadora como entidades Geocerca del dominio. */
  async listarGeocercas() { noImplementado('RikuyRepositoryPort', 'listarGeocercas'); }

  /**
   * Envía una lectura de la cápsula (real o simulada) al backend Rikuy.
   * @returns {Promise<{enviado: boolean, lecturaId: string}>} enviado=false si Rikuy no está disponible.
   */
  async registrarLectura() { noImplementado('RikuyRepositoryPort', 'registrarLectura'); }
}
