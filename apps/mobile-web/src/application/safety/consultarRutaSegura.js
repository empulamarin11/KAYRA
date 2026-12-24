import { evaluarRiesgoEnGeocercas } from '../../domain/safety/services';

/**
 * Caso de uso de A2 · Mi ruta segura: reúne posición, geocercas y continuidad de la cápsula
 * y deja que el dominio decida el nivel de riesgo. No conoce REST ni React.
 */
export class ConsultarRutaSegura {
  /** @param {{repositorioRikuy: import('../ports/safetyPorts').RikuyRepositoryPort}} dependencias */
  constructor({ repositorioRikuy }) {
    if (!repositorioRikuy) throw new Error('ConsultarRutaSegura requiere repositorioRikuy.');
    this.repositorioRikuy = repositorioRikuy;
  }

  /**
   * @param {{portadoraId: string}} entrada
   * @returns {Promise<Readonly<object>>} Vista de la ruta lista para la presentación.
   */
  async ejecutar({ portadoraId }) {
    if (!portadoraId) throw new Error('Se requiere la Portadora para consultar su ruta.');
    const [capsula, geocercas] = await Promise.all([
      this.repositorioRikuy.obtenerEstadoCapsula(portadoraId),
      this.repositorioRikuy.listarGeocercas(portadoraId),
    ]);
    const continuidad = capsula?.continuidad ?? null;
    // Sin señal se muestra la última coordenada conocida, nunca como posición en vivo.
    const posicion = continuidad?.sinSenal
      ? continuidad.ultimaCoordenadaConocida ?? capsula?.posicion ?? null
      : capsula?.posicion ?? null;
    return Object.freeze({
      portadoraId,
      posicion,
      enVivo: Boolean(posicion) && !continuidad?.sinSenal && !posicion.esRespaldo,
      geocercas: Object.freeze([...geocercas]),
      riesgo: evaluarRiesgoEnGeocercas(posicion, geocercas),
      continuidad,
      fuente: capsula?.fuente ?? 'sin_datos',
    });
  }
}
