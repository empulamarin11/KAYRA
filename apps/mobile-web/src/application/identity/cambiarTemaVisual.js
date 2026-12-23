/**
 * Caso de uso: cambiar el tema visual elegido (pantalla A4 Mi ID y privacidad de la Portadora).
 * Usa el MISMO ThemePreferencePort que la consola B3 de la Cuidadora: guardarTema(id, tema)
 * y obtenerPreferencias(id). Guarda primero y publica TemaVisualActualizado después.
 */

import { crearIdentificadorVinculo, crearTemaVisual, TEMAS_VISUALES, TEMA_VISUAL_POR_DEFECTO } from '../../domain/identity/valueObjects';
import { TemaVisualActualizado } from '../../domain/identity/events';

/**
 * Consulta y cambia el tema visual de una Portadora (RKY) o Cuidadora (FAM).
 */
export class CambiarTemaVisual {
  /**
   * @param {{
   *   puertoPreferenciasTema: import('../ports/identityPorts').ThemePreferencePort,
   *   publicadorEventos?: import('../ports/identityPorts').IdentityEventPublisherPort,
   * }} dependencias - Puertos de salida.
   */
  constructor({ puertoPreferenciasTema, publicadorEventos = null }) {
    if (!puertoPreferenciasTema?.obtenerPreferencias || !puertoPreferenciasTema?.guardarTema) {
      throw new TypeError('Se requiere ThemePreferencePort completo.');
    }
    this.puertoPreferenciasTema = puertoPreferenciasTema;
    this.publicadorEventos = publicadorEventos;
  }

  /** Catálogo de temas para pintar el selector de la pantalla A4. */
  temasDisponibles() {
    return TEMAS_VISUALES;
  }

  /**
   * Tema actual. Si no hay preferencia guardada, devuelve el tema por defecto.
   * @param {{identificador: string}} datos
   * @returns {Promise<Readonly<{identificador: string, tema: string}>>}
   */
  async obtener({ identificador } = {}) {
    const id = crearIdentificadorVinculo(identificador).valor;
    const preferencias = await this.puertoPreferenciasTema.obtenerPreferencias(id);
    let tema = TEMA_VISUAL_POR_DEFECTO;
    try {
      tema = crearTemaVisual(preferencias?.tema || TEMA_VISUAL_POR_DEFECTO).valor;
    } catch {
      tema = TEMA_VISUAL_POR_DEFECTO; // un tema desconocido guardado no rompe la pantalla
    }
    return Object.freeze({ identificador: id, tema });
  }

  /**
   * Cambia el tema y publica TemaVisualActualizado solo si realmente cambió.
   * @param {{identificador: string, tema: string}} datos
   * @returns {Promise<Readonly<{identificador: string, tema: string, cambio: boolean, eventos: ReadonlyArray<object>, eventosPublicados: boolean}>>}
   */
  async ejecutar({ identificador, tema } = {}) {
    const id = crearIdentificadorVinculo(identificador).valor;
    const temaNuevo = crearTemaVisual(tema).valor;

    let temaAnterior = null;
    try {
      temaAnterior = (await this.obtener({ identificador: id })).tema;
    } catch {
      temaAnterior = null; // si no se pudo leer, igual se intenta guardar el nuevo tema
    }
    if (temaAnterior === temaNuevo) {
      return Object.freeze({ identificador: id, tema: temaNuevo, cambio: false, eventos: Object.freeze([]), eventosPublicados: false });
    }

    await this.puertoPreferenciasTema.guardarTema(id, temaNuevo);

    const eventos = Object.freeze([TemaVisualActualizado({ identificador: id, temaAnterior, temaNuevo })]);
    let eventosPublicados = false;
    if (this.publicadorEventos?.publicar) {
      try {
        await this.publicadorEventos.publicar(eventos);
        eventosPublicados = true;
      } catch {
        eventosPublicados = false;
      }
    }
    return Object.freeze({ identificador: id, tema: temaNuevo, cambio: true, eventos, eventosPublicados });
  }
}