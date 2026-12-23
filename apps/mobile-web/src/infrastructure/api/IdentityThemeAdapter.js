/**
 * Adaptador del tema visual para Portadora (RKY) y Cuidadora (FAM). Implementa ThemePreferencePort
 * con la MISMA firma que usa la consola B3: obtenerPreferencias(id) y guardarTema(id, tema).
 * Usa /identity/preferences/{id} y guarda una copia local, de modo que el tema elegido
 * se mantiene aunque no haya red. Indica con `sincronizado` si el backend lo confirmó.
 */

import { kayraApi } from './kayraApiClient';
import { offlineStorage } from '../storage/offlineQueue';
import { crearIdentificadorVinculo, crearTemaVisual } from '../../domain/identity/valueObjects';

const CLAVE_TEMA = (id) => `identity-tema:${id}`;

/**
 * Preferencias visuales con respaldo local.
 */
export class IdentityThemeAdapter {
  /**
   * @param {{apiClient?: object, almacenamiento?: object}} dependencias - Inyectables para pruebas.
   */
  constructor({ apiClient = kayraApi, almacenamiento = offlineStorage } = {}) {
    if (!apiClient?.request) throw new TypeError('El cliente HTTP debe exponer request().');
    this.apiClient = apiClient;
    this.almacenamiento = almacenamiento;
  }

  async _guardarLocal(id, tema) {
    try {
      await this.almacenamiento?.saveSnapshotCache?.(CLAVE_TEMA(id), { tema });
    } catch {
      // Si no hay almacenamiento, el tema solo dura esta sesión.
    }
  }

  async _leerLocal(id) {
    try {
      return (await this.almacenamiento?.loadSnapshotCache?.(CLAVE_TEMA(id)))?.tema || null;
    } catch {
      return null;
    }
  }

  /**
   * @param {string} identificador - RKY-XXXX o FAM-XXXX.
   * @returns {Promise<Readonly<{identificador: string, tema: string|null, sincronizado: boolean}>>}
   */
  async obtenerPreferencias(identificador) {
    const id = crearIdentificadorVinculo(identificador).valor;
    try {
      const respuesta = await this.apiClient.request(`/identity/preferences/${encodeURIComponent(id)}`);
      const tema = respuesta?.tema ?? respuesta?.theme ?? null;
      if (tema) await this._guardarLocal(id, tema);
      return Object.freeze({ identificador: id, tema, sincronizado: true });
    } catch {
      return Object.freeze({ identificador: id, tema: await this._leerLocal(id), sincronizado: false });
    }
  }

  /**
   * Guarda localmente y luego intenta confirmar en el backend.
   * @param {string} identificador
   * @param {string} tema - Uno de TEMAS_VISUALES.
   * @returns {Promise<Readonly<{identificador: string, tema: string, sincronizado: boolean}>>}
   */
  async guardarTema(identificador, tema) {
    const id = crearIdentificadorVinculo(identificador).valor;
    const temaValido = crearTemaVisual(tema).valor;
    await this._guardarLocal(id, temaValido);
    try {
      await this.apiClient.request(`/identity/preferences/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({ tema: temaValido }),
      });
      return Object.freeze({ identificador: id, tema: temaValido, sincronizado: true });
    } catch {
      return Object.freeze({ identificador: id, tema: temaValido, sincronizado: false });
    }
  }
}

/** Instancia por defecto para la raíz de composición. */
export const identityThemeAdapter = new IdentityThemeAdapter();