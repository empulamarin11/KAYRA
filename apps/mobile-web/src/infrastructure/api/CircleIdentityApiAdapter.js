/**
 * Adaptador de identidad para círculo y preferencias visuales.
 * Usa el endpoint de autenticación disponible para vínculos y mantiene respaldo local para identidad/temas.
 */

import { kayraApi } from './kayraApiClient';
import { offlineStorage } from '../storage/offlineQueue';
import { crearIdentificadorVinculo } from '../../domain/identity/valueObjects';
import { traducirPayloadRestAlDominio, traducirPayloadDominioAlTransporte } from '../acl/assistantAcl';

/**
 * Congela una copia simple de los resultados para que la aplicación no mute la caché accidentalmente.
 * @param {unknown} valor - Resultado de red o almacenamiento.
 * @returns {unknown} Copia profundamente inmutable.
 */
const congelarProfundo = (valor) => {
  if (!valor || typeof valor !== 'object') return valor;
  if (Array.isArray(valor)) return Object.freeze(valor.map(congelarProfundo));
  return Object.freeze(Object.fromEntries(Object.entries(valor).map(([clave, elemento]) => [clave, congelarProfundo(elemento)])));
};

/**
 * Normaliza variaciones del contrato HTTP a un agregado español de círculo.
 * @param {object} entrada - Respuesta ya pasada por la ACL.
 * @param {string|null} identificadorConsulta - ID de búsqueda que permite completar datos parciales.
 * @returns {Readonly<object>} Vista de círculo con portadoraId y cuidadoraId.
 */
const normalizarCirculo = (entrada = {}, identificadorConsulta = null) => {
  const raiz = entrada.circulo || entrada.circle || entrada;
  const portadora = raiz.portadora || null;
  const cuidadora = raiz.cuidadora || null;
  const portadoraId = raiz.portadoraId || portadora?.identificador
    || (identificadorConsulta?.startsWith('RKY-') ? identificadorConsulta : null);
  const cuidadoraId = raiz.cuidadoraId || cuidadora?.identificador
    || (identificadorConsulta?.startsWith('FAM-') ? identificadorConsulta : null);
  return congelarProfundo({
    ...raiz,
    portadoraId,
    cuidadoraId,
    portadora: portadora || (portadoraId ? { identificador: portadoraId, nombre: null } : null),
    cuidadora: cuidadora || (cuidadoraId ? { identificador: cuidadoraId, nombre: null } : null),
  });
};

/**
 * Adaptador que implementa CircleManagementPort y ThemePreferencePort con REST y caché local.
 */
export class CircleIdentityApiAdapter {
  /**
   * Inyecta cliente HTTP, fetch y almacenamiento multiplataforma para facilitar pruebas.
   * @param {{apiClient?: object, fetchImpl?: Function, almacenamiento?: object}} dependencias - Adaptadores externos.
   */
  constructor({ apiClient = kayraApi, fetchImpl = globalThis.fetch, almacenamiento = offlineStorage } = {}) {
    if (!apiClient?.getBaseUrl) throw new TypeError('El cliente HTTP debe exponer getBaseUrl().');
    this.apiClient = apiClient;
    this.fetchImpl = fetchImpl;
    this.almacenamiento = almacenamiento;
  }

  /**
   * Ejecuta una llamada REST con el origen obtenido del cliente sin editarlo.
   * @param {string} ruta - Ruta pública de identity.
   * @param {object} opciones - Opciones estándar de fetch.
   * @returns {Promise<unknown>} JSON exitoso del contrato público.
   * @throws {Error} Error HTTP con estado y cuerpo conservados.
   */
  async _solicitar(ruta, opciones = {}) {
    if (typeof this.fetchImpl !== 'function') throw new TypeError('No existe una implementación fetch disponible.');
    const baseUrl = this.apiClient.getBaseUrl().replace(/\/$/, '');
    const respuesta = await this.fetchImpl(`${baseUrl}${ruta}`, {
      ...opciones,
      headers: { 'Content-Type': 'application/json', ...(opciones.headers || {}) },
    });
    let payload;
    try {
      payload = await respuesta.json();
    } catch {
      payload = {};
    }
    if (!respuesta.ok) {
      const error = new Error(`El servicio identity respondió HTTP ${respuesta.status}.`);
      error.status = respuesta.status;
      error.payload = payload;
      throw error;
    }
    return payload;
  }

  /**
   * Degrada por falta de red, rutas identity aún no integradas o códigos que el backend local no tiene sembrados.
   * @param {Error} error - Fallo de fetch o estado HTTP.
   * @returns {boolean} Si corresponde continuar con almacenamiento local.
   */
  _debeUsarRespaldo(error) {
    return [400, 404, 405].includes(error?.status) || ['TypeError', 'AbortError', 'NetworkError'].includes(error?.name);
  }

  /**
   * Recupera una relación guardada por el adaptador o un snapshot existente de mobile-web.
   * @param {string} identificador - Identificador RKY/FAM solicitado.
   * @returns {Promise<Readonly<object>>} Círculo local aunque aún no exista vínculo remoto.
   */
  async _leerCirculoLocal(identificador) {
    const clave = `assistant-circle:${identificador}`;
    let almacenado = await this.almacenamiento.loadSnapshotCache(clave);
    if (!almacenado) {
      const snapshotHeredado = await this.almacenamiento.loadSnapshotCache(identificador);
      if (snapshotHeredado) almacenado = traducirPayloadRestAlDominio(snapshotHeredado);
    }
    return normalizarCirculo(almacenado || {}, identificador);
  }

  /**
   * Guarda el círculo bajo las dos identidades para permitir consultas autónomas por cualquiera.
   * @param {object} circulo - Agregado ya normalizado en español.
   * @returns {Promise<void>} Se resuelve al terminar el respaldo multiplataforma.
   */
  async _guardarCirculoLocal(circulo) {
    const claves = [circulo.portadoraId, circulo.cuidadoraId].filter(Boolean);
    await Promise.all(claves.map((identificador) => (
      this.almacenamiento.saveSnapshotCache(`assistant-circle:${identificador}`, circulo)
    )));
  }

  /**
   * Añade/actualiza un RKY dentro del índice local de la Cuidadora para conservar varios vínculos.
   * @param {string} cuidadoraId - Identidad FAM propietaria de la colección.
   * @param {{portadoraId: string, nombre?: string|null, estado?: string, pendiente?: boolean}} pulsera - ID y estado de vínculo.
   * @returns {Promise<ReadonlyArray<object>>} Colección persistida mediante SQLite/localStorage/memoria.
   */
  async _guardarPulseraVinculada(cuidadoraId, pulsera) {
    const clave = `assistant-linked-carriers:${cuidadoraId}`;
    const actuales = await this.almacenamiento.loadSnapshotCache(clave);
    const lista = Array.isArray(actuales) ? [...actuales] : [];
    const nueva = Object.freeze({
      portadoraId: pulsera.portadoraId,
      nombre: pulsera.nombre || null,
      estado: pulsera.estado || 'sincronizada',
      pendiente: Boolean(pulsera.pendiente),
    });
    const indice = lista.findIndex((item) => item.portadoraId === nueva.portadoraId);
    if (indice >= 0) lista[indice] = nueva;
    else lista.push(nueva);
    const resultado = Object.freeze(lista);
    await this.almacenamiento.saveSnapshotCache(clave, resultado);
    return resultado;
  }

  /** Devuelve la lista local de IDs vinculados, incorporando el ID activo como respaldo inicial. */
  async listarPulserasVinculadas(cuidadoraId, pulseraActual = null) {
    const identidad = crearIdentificadorVinculo(cuidadoraId);
    if (identidad.tipo !== 'Cuidadora') throw new TypeError('cuidadoraId debe cumplir FAM-XXXX.');
    const clave = `assistant-linked-carriers:${cuidadoraId}`;
    const actuales = await this.almacenamiento.loadSnapshotCache(clave);
    let lista = Array.isArray(actuales) ? actuales : [];
    const yaExiste = lista.some((item) => item.portadoraId === pulseraActual?.portadoraId);
    if (pulseraActual?.portadoraId && !yaExiste) {
      lista = await this._guardarPulseraVinculada(cuidadoraId, pulseraActual);
    }
    return Object.freeze([...lista]);
  }

  /**
   * Obtiene /identity/circle/{id}, con respaldo del almacenamiento local ante red o ruta ausente.
   * @param {string} identificador - ID español de la Portadora o Cuidadora.
   * @returns {Promise<Readonly<object>>} Agregado de círculo traducido a español.
   */
  async obtenerCirculo(identificador) {
    crearIdentificadorVinculo(identificador);
    try {
      const payload = await this._solicitar(`/identity/circle/${encodeURIComponent(identificador)}`);
      const circulo = normalizarCirculo(traducirPayloadRestAlDominio(payload), identificador);
      await this._guardarCirculoLocal(circulo);
      return circulo;
    } catch (error) {
      if (!this._debeUsarRespaldo(error)) throw error;
      return this._leerCirculoLocal(identificador);
    }
  }

  /**
   * Persiste vínculo en /auth/link y actualiza la lista local de IDs; si el backend no conoce el código,
   * la cola offline conserva la acción para reintentarla.
   * @param {{portadoraId: string, cuidadoraId: string}} vinculo - IDs del Lenguaje Ubicuo.
   * @returns {Promise<Readonly<object>>} Círculo enlazado desde red o respaldo local.
   */
  async vincularPortadora({ portadoraId, cuidadoraId }) {
    const portadora = crearIdentificadorVinculo(portadoraId);
    const cuidadora = crearIdentificadorVinculo(cuidadoraId);
    if (portadora.tipo !== 'Portadora' || cuidadora.tipo !== 'Cuidadora') {
      throw new TypeError('El vínculo requiere portadoraId RKY y cuidadoraId FAM.');
    }
    const cuerpo = traducirPayloadDominioAlTransporte({ portadoraId, cuidadoraId });
    try {
      const payload = await this._solicitar('/auth/link', {
        method: 'POST',
        body: JSON.stringify(cuerpo),
      });
      const remoto = normalizarCirculo(traducirPayloadRestAlDominio(payload), portadoraId);
      const circulo = normalizarCirculo({
        ...remoto,
        portadoraId,
        cuidadoraId,
        portadora: {
          ...(remoto.portadora || {}),
          identificador: portadoraId,
          nombre: payload.carrier_name || remoto.portadora?.nombre || null,
        },
        cuidadora: {
          ...(remoto.cuidadora || {}),
          identificador: cuidadoraId,
          nombre: payload.caregiver_name || remoto.cuidadora?.nombre || null,
        },
      });
      await this._guardarCirculoLocal(circulo);
      await this._guardarPulseraVinculada(cuidadoraId, {
        portadoraId,
        nombre: payload.carrier_name || circulo.portadora?.nombre,
        estado: 'sincronizada',
      });
      return circulo;
    } catch (error) {
      if (!this._debeUsarRespaldo(error)) throw error;
      const circulo = normalizarCirculo({
        portadoraId,
        cuidadoraId,
        portadora: { identificador: portadoraId, nombre: null },
        cuidadora: { identificador: cuidadoraId, nombre: null },
        vinculoPendiente: true,
      });
      await this._guardarCirculoLocal(circulo);
      await this._guardarPulseraVinculada(cuidadoraId, {
        portadoraId,
        estado: 'pendiente de sincronización',
        pendiente: true,
      });
      await this.almacenamiento.enqueueAction({
        endpoint: '/auth/link',
        method: 'POST',
        body: JSON.stringify(cuerpo),
      });
      return circulo;
    }
  }

  /**
   * Alias semántico del flujo B3, que comparte la vinculación autenticada del círculo.
   * @param {{portadoraId: string, cuidadoraId: string}} vinculo - Identidades españolas.
   * @returns {Promise<Readonly<object>>} Círculo registrado o guardado localmente.
   */
  async vincularNuevaPortadoraB3(vinculo) {
    return this.vincularPortadora(vinculo);
  }

  /**
   * Lee /identity/preferences/{id}; si el endpoint no existe usa una preferencia local por defecto.
   * @param {string} cuidadoraId - ID FAM de la Cuidadora.
   * @returns {Promise<Readonly<object>>} Preferencias con claves españolas.
   */
  async obtenerPreferencias(cuidadoraId) {
    const identidad = crearIdentificadorVinculo(cuidadoraId);
    if (identidad.tipo !== 'Cuidadora') throw new TypeError('cuidadoraId debe cumplir FAM-XXXX.');
    try {
      const payload = await this._solicitar(`/identity/preferences/${encodeURIComponent(cuidadoraId)}`);
      const preferencias = congelarProfundo(traducirPayloadRestAlDominio(payload));
      await this.almacenamiento.saveSnapshotCache(`assistant-preferences:${cuidadoraId}`, preferencias);
      return preferencias;
    } catch (error) {
      if (!this._debeUsarRespaldo(error)) throw error;
      return (await this.almacenamiento.loadSnapshotCache(`assistant-preferences:${cuidadoraId}`))
        || Object.freeze({ cuidadoraId, tema: 'Calma Andina' });
    }
  }

  /**
   * Actualiza /identity/preferences/{id}; deja cambio local y acción pendiente si identity no responde.
   * @param {string} cuidadoraId - ID FAM de la Cuidadora.
   * @param {string} tema - Tema visual ya validado por aplicación.
   * @returns {Promise<Readonly<object>>} Preferencias persistidas en remoto o localmente.
   */
  async guardarTema(cuidadoraId, tema) {
    const identidad = crearIdentificadorVinculo(cuidadoraId);
    if (identidad.tipo !== 'Cuidadora') throw new TypeError('cuidadoraId debe cumplir FAM-XXXX.');
    const cuerpo = traducirPayloadDominioAlTransporte({ tema });
    try {
      const payload = await this._solicitar(`/identity/preferences/${encodeURIComponent(cuidadoraId)}`, {
        method: 'PUT',
        body: JSON.stringify(cuerpo),
      });
      const preferencias = congelarProfundo({
        cuidadoraId,
        ...traducirPayloadRestAlDominio(payload),
        tema,
      });
      await this.almacenamiento.saveSnapshotCache(`assistant-preferences:${cuidadoraId}`, preferencias);
      return preferencias;
    } catch (error) {
      if (!this._debeUsarRespaldo(error)) throw error;
      const preferencias = Object.freeze({ cuidadoraId, tema, pendienteDeSincronizacion: true });
      await this.almacenamiento.saveSnapshotCache(`assistant-preferences:${cuidadoraId}`, preferencias);
      await this.almacenamiento.enqueueAction({
        endpoint: `/identity/preferences/${encodeURIComponent(cuidadoraId)}`,
        method: 'PUT',
        body: JSON.stringify(cuerpo),
      });
      return preferencias;
    }
  }
}
