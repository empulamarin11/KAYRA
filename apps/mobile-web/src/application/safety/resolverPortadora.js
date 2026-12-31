/**
 * Caso de uso de Rikuy (Integrante 2): ¿de qué Portadora es la cápsula que se mira?
 * - La Portadora (Camila) mira la suya: su propio id de sesión.
 * - La Cuidadora (Mamá Elena) mira la de la persona que cuida (vínculo por código KRY-…).
 * - Sin vínculo (cuenta demo), se usa la Portadora de respaldo del snapshot (RKY-7429).
 * No conoce REST ni React.
 */
export class ResolverPortadora {
  /** @param {{repositorioRikuy: import('../ports/safetyPorts').RikuyRepositoryPort}} dependencias */
  constructor({ repositorioRikuy }) {
    if (!repositorioRikuy) throw new Error('ResolverPortadora requiere repositorioRikuy.');
    this.repositorioRikuy = repositorioRikuy;
  }

  /**
   * @param {{usuarioId: string|null, rol: string, respaldo?: {id: string|null, nombre: string}}} entrada
   * @returns {Promise<{portadoraId: string|null, nombre: string}>}
   */
  async ejecutar({ usuarioId, rol, respaldo = { id: null, nombre: '' } }) {
    if (!usuarioId) return Object.freeze({ portadoraId: respaldo.id, nombre: respaldo.nombre });
    if (rol !== 'caregiver') return Object.freeze({ portadoraId: usuarioId, nombre: respaldo.nombre });
    const vinculada = await this.repositorioRikuy.buscarPortadoraVinculada(usuarioId);
    return vinculada
      ? Object.freeze({ portadoraId: vinculada.id, nombre: vinculada.nombre || respaldo.nombre })
      : Object.freeze({ portadoraId: respaldo.id, nombre: respaldo.nombre });
  }
}
