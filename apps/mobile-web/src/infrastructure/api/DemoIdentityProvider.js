/**
 * Proveedor de identidad DEMO. Implementa IdentityProviderPort.
 * Conserva el acceso rápido actual (Camila RKY-7429 / Mamá Elena FAM-3018) SIN contraseñas.
 * Usa POST /auth/demo-login; si no hay red, entra con los perfiles demo conocidos para que
 * la presentación funcione offline. Un error HTTP real (por ejemplo, ID inexistente) sí se informa.
 */

import { kayraApi } from './kayraApiClient';
import { offlineStorage } from '../storage/offlineQueue';
import { crearIdentificadorVinculo } from '../../domain/identity/valueObjects';
import { traducirPersonaAlDominio } from '../acl/identityAcl';

const CLAVE_SESION = 'identity-sesion-actual';

/** Perfiles demo sembrados en el backend, usados solo como respaldo sin red. */
export const PERFILES_DEMO = Object.freeze({
  'RKY-7429': Object.freeze({ rol: 'Portadora', identificador: 'RKY-7429', nombre: 'Camila', vinculadoCon: 'FAM-3018', nombreVinculado: 'Mamá Elena', consentimiento: null }),
  'FAM-3018': Object.freeze({ rol: 'Cuidadora', identificador: 'FAM-3018', nombre: 'Mamá Elena', vinculadoCon: 'RKY-7429', nombreVinculado: 'Camila', consentimiento: null }),
});

const esErrorDeRed = (error) => error?.name === 'AbortError' || !/^HTTP \d{3}/.test(String(error?.message ?? ''));

/**
 * Acceso rápido demo contra el backend, con respaldo offline.
 */
export class DemoIdentityProvider {
  /**
   * @param {{apiClient?: object, almacenamiento?: object}} dependencias - Inyectables para pruebas.
   */
  constructor({ apiClient = kayraApi, almacenamiento = offlineStorage } = {}) {
    if (!apiClient?.demoLogin) throw new TypeError('El cliente HTTP debe exponer demoLogin().');
    this.apiClient = apiClient;
    this.almacenamiento = almacenamiento;
    this._sesion = null;
  }

  /**
   * Inicia sesión demo por ID.
   * @param {{identificador: string}} datos
   * @returns {Promise<Readonly<object>>} Sesión en lenguaje del dominio.
   */
  async iniciarSesionDemo({ identificador }) {
    const id = crearIdentificadorVinculo(identificador).valor;
    let sesion;
    try {
      sesion = traducirPersonaAlDominio(await this.apiClient.demoLogin(id));
    } catch (error) {
      if (!esErrorDeRed(error) || !PERFILES_DEMO[id]) throw error;
      sesion = PERFILES_DEMO[id]; // sin red: acceso demo offline
    }
    this._sesion = Object.freeze({ ...sesion, iniciadaEn: new Date().toISOString() });
    try {
      await this.almacenamiento?.saveSnapshotCache?.(CLAVE_SESION, this._sesion);
    } catch {
      // Recordar la sesión es opcional.
    }
    return this._sesion;
  }

  /** Cierra la sesión actual. */
  async cerrarSesion() {
    this._sesion = null;
    try {
      await this.almacenamiento?.saveSnapshotCache?.(CLAVE_SESION, null);
    } catch {
      // Sin caché disponible no hay nada que limpiar.
    }
    return true;
  }

  /** Sesión actual (memoria o caché) o null. */
  async obtenerSesionActual() {
    if (this._sesion) return this._sesion;
    try {
      this._sesion = (await this.almacenamiento?.loadSnapshotCache?.(CLAVE_SESION)) || null;
    } catch {
      this._sesion = null;
    }
    return this._sesion;
  }
}

/** Instancia por defecto para la raíz de composición. */
export const demoIdentityProvider = new DemoIdentityProvider();