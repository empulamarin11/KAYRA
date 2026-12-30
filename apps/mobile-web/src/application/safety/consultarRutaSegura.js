import { evaluarRiesgoEnGeocercas } from '../../domain/safety/services';

/**
 * Caso de uso de A2 · Mi ruta segura: reúne posición, geocercas y continuidad de la cápsula
 * y deja que el dominio decida el nivel de riesgo. No conoce REST ni React.
 */
export class ConsultarRutaSegura {
  /**
   * @param {{repositorioRikuy: import('../ports/safetyPorts').RikuyRepositoryPort,
   *   lecturasEnVivo?: import('../ports/safetyPorts').AlertasRikuyPort}} dependencias
   */
  constructor({ repositorioRikuy, lecturasEnVivo = null }) {
    if (!repositorioRikuy) throw new Error('ConsultarRutaSegura requiere repositorioRikuy.');
    this.repositorioRikuy = repositorioRikuy;
    this.lecturasEnVivo = lecturasEnVivo;
  }

  /**
   * Tiempo real: cada vez que la cápsula manda una lectura nueva vuelve a consultar la ruta
   * y la entrega al instante. Sin canal en vivo no hace nada (queda el refresco periódico).
   * @param {{portadoraId: string, usuarioId: string, alActualizar: (ruta: object) => void, alFallar?: (error: Error) => void}} entrada
   * @returns {() => void} Deja de seguir la ruta.
   */
  seguirEnVivo({ portadoraId, usuarioId, alActualizar, alFallar = () => {} }) {
    if (!this.lecturasEnVivo || !portadoraId || !usuarioId) return () => {};
    return this.lecturasEnVivo.escucharLecturas(usuarioId, (aviso) => {
      if (aviso.portadoraId && aviso.portadoraId !== portadoraId) return;
      this.ejecutar({ portadoraId }).then(alActualizar, alFallar);
    });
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
    const actual = capsula?.posicion ?? null;
    const ultimaConocida = continuidad?.ultimaCoordenadaConocida ?? null;
    // Sin señal se muestra la última coordenada conocida, nunca como posición en vivo.
    // Si la última lectura llegó sin GPS (por ejemplo, sólo pulso), también se usa la última conocida.
    const posicion = continuidad?.sinSenal ? ultimaConocida ?? actual : actual ?? ultimaConocida;
    return Object.freeze({
      portadoraId,
      posicion,
      enVivo: Boolean(posicion) && posicion === actual && !continuidad?.sinSenal && !posicion.esRespaldo,
      geocercas: Object.freeze([...geocercas]),
      riesgo: evaluarRiesgoEnGeocercas(posicion, geocercas),
      continuidad,
      // Para la pantalla 08 · Cápsula: lectura de sensores y alertas abiertas de la misma consulta.
      sensores: capsula?.sensores ?? null,
      alertasAbiertas: Object.freeze([...(capsula?.alertasAbiertas ?? [])]),
      fuente: capsula?.fuente ?? 'sin_datos',
    });
  }
}
