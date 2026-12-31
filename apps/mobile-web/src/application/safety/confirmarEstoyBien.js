/**
 * Caso de uso de la pantalla 12 · Caída (Integrante 2): la Portadora tocó "Estoy bien".
 * Cierra la alerta de caída en Rikuy; el backend avisa a la familia con AlertaCaidaCancelada.
 * No conoce REST ni React.
 */
export class ConfirmarEstoyBien {
  /** @param {{repositorioRikuy: import('../ports/safetyPorts').RikuyRepositoryPort}} dependencias */
  constructor({ repositorioRikuy }) {
    if (!repositorioRikuy) throw new Error('ConfirmarEstoyBien requiere repositorioRikuy.');
    this.repositorioRikuy = repositorioRikuy;
  }

  /**
   * @param {{portadoraId: string}} entrada
   * @returns {Promise<{cancelada: boolean, alertaId: string|null}>}
   */
  async ejecutar({ portadoraId }) {
    if (!portadoraId) throw new Error('Se requiere la Portadora para confirmar que está bien.');
    return this.repositorioRikuy.cancelarCaida(portadoraId);
  }
}
