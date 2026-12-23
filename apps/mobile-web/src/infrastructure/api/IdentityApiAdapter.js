/**
 * Adaptador REST de identidad. Implementa IdentityRepositoryPort y ConsentRepositoryPort
 * usando el backend actual (/auth/register, /auth/link, /auth/consent, /sync/snapshot).
 * Toda traducción inglés ↔ español pasa por la ACL (identityAcl.js); el dominio nunca ve unique_id ni carrier.
 * Las lecturas usan caché local si no hay red; las escrituras NUNCA se simulan como exitosas.
 */

import { kayraApi } from './kayraApiClient';
import { offlineStorage } from '../storage/offlineQueue';
import { crearIdentificadorVinculo } from '../../domain/identity/valueObjects';
import {
  traducirPersonaAlDominio,
  traducirRegistroAlTransporte,
  traducirConsentimientoAlDominio,
  traducirConsentimientoAlTransporte,
  traducirVinculoAlTransporte,
} from '../acl/identityAcl';

const congelarProfundo = (valor) => {
  if (!valor || typeof valor !== 'object') return valor;
  if (Array.isArray(valor)) return Object.freeze(valor.map(congelarProfundo));
  return Object.freeze(Object.fromEntries(Object.entries(valor).map(([clave, elemento]) => [clave, congelarProfundo(elemento)])));
};

const CLAVE_PERSONA = (id) => `identity-persona:${id}`;
const CLAVE_CONSENTIMIENTO = (id) => `identity-consentimiento:${id}`;

/** Errores de red/timeout permiten usar la caché; errores HTTP 4xx/5xx se propagan. */
const esErrorDeRed = (error) => error?.name === 'AbortError' || !/^HTTP \d{3}/.test(String(error?.message ?? ''));

/** Persona del snapshot (carrier/caregiver) → datos simples del dominio. */
const personaDesdeSnapshot = (snapshot, id) => {
  const esPortadora = crearIdentificadorVinculo(id).tipo === 'Portadora';
  const datos = esPortadora ? snapshot?.carrier : snapshot?.caregiver;
  if (!datos?.unique_id) return null;
  return congelarProfundo({
    identificador: String(datos.unique_id).toUpperCase(),
    nombre: datos.full_name ?? null,
    relacion: datos.relationship ?? '',
  });
};

/**
 * Implementa IdentityRepositoryPort + ConsentRepositoryPort contra el backend REST.
 */
export class IdentityApiAdapter {
  /**
   * @param {{apiClient?: object, almacenamiento?: object}} dependencias - Inyectables para pruebas.
   */
  constructor({ apiClient = kayraApi, almacenamiento = offlineStorage } = {}) {
    if (!apiClient?.registerUser || !apiClient?.getSnapshot) throw new TypeError('El cliente HTTP de KAYRA es obligatorio.');
    this.apiClient = apiClient;
    this.almacenamiento = almacenamiento;
  }

  async _guardarCache(clave, valor) {
    try {
      await this.almacenamiento?.saveSnapshotCache?.(clave, valor);
    } catch {
      // La caché es un respaldo; si falla no se interrumpe el flujo.
    }
  }

  async _leerCache(clave) {
    try {
      return (await this.almacenamiento?.loadSnapshotCache?.(clave)) || null;
    } catch {
      return null;
    }
  }

  // ---------- IdentityRepositoryPort ----------

  /** POST /auth/register → persona del dominio con su IdentificadorVinculo asignado. */
  async registrarPersona({ rol, nombre, relacion, temaVisual }) {
    const respuesta = await this.apiClient.registerUser(traducirRegistroAlTransporte({ rol, nombre, relacion }));
    const persona = traducirPersonaAlDominio(respuesta);
    const resultado = congelarProfundo({
      identificador: persona.identificador,
      nombre: persona.nombre,
      relacion: relacion ?? '',
      temaVisual: temaVisual ?? null,
      consentimiento: persona.consentimiento,
    });
    await this._guardarCache(CLAVE_PERSONA(persona.identificador), resultado);
    return resultado;
  }

  /** GET /sync/snapshot/{id} → Portadora o Cuidadora. Sin red, usa la caché. */
  async obtenerPersona(identificador) {
    const id = crearIdentificadorVinculo(identificador).valor;
    try {
      const persona = personaDesdeSnapshot(await this.apiClient.getSnapshot(id), id);
      if (persona) await this._guardarCache(CLAVE_PERSONA(id), persona);
      return persona;
    } catch (error) {
      if (!esErrorDeRed(error)) throw error;
      return this._leerCache(CLAVE_PERSONA(id));
    }
  }

  /** GET /sync/snapshot/{id} → datos simples para reconstruirVinculoFamiliar. */
  async obtenerVinculo(identificador) {
    const id = crearIdentificadorVinculo(identificador).valor;
    const snapshot = await this.apiClient.getSnapshot(id);
    const portadora = personaDesdeSnapshot(snapshot, snapshot?.carrier?.unique_id || 'RKY-0000');
    const cuidadora = personaDesdeSnapshot(snapshot, snapshot?.caregiver?.unique_id || 'FAM-0000');
    if (!portadora || !cuidadora) return null;
    return congelarProfundo({
      identificador: portadora.identificador,
      portadora,
      cuidadora,
      consentimiento: traducirConsentimientoAlDominio(snapshot.consent, portadora.identificador),
    });
  }

  /** POST /auth/link con los IDs del VinculoFamiliar. */
  async guardarVinculo(vinculo) {
    const portadoraId = vinculo?.portadora?.identificador?.valor ?? vinculo?.portadoraId;
    const cuidadoraId = vinculo?.cuidadora?.identificador?.valor ?? vinculo?.cuidadoraId;
    const cuerpo = traducirVinculoAlTransporte({ portadoraId, cuidadoraId });
    const respuesta = await this.apiClient.linkIds(cuerpo.carrier_id, cuerpo.caregiver_id);
    return congelarProfundo({ portadoraId, cuidadoraId, confirmado: Boolean(respuesta) });
  }

  // ---------- ConsentRepositoryPort ----------

  /** GET /sync/snapshot/{id}.consent → ConsentimientoLOPDP. Sin red, usa la caché. */
  async obtenerConsentimiento(titularId) {
    const id = crearIdentificadorVinculo(titularId).valor;
    try {
      const snapshot = await this.apiClient.getSnapshot(id);
      const consentimiento = traducirConsentimientoAlDominio(snapshot?.consent, id);
      if (consentimiento) await this._guardarCache(CLAVE_CONSENTIMIENTO(id), consentimiento);
      return consentimiento;
    } catch (error) {
      if (!esErrorDeRed(error)) throw error;
      return this._leerCache(CLAVE_CONSENTIMIENTO(id));
    }
  }

  /** PUT /auth/consent/{id} con las finalidades traducidas. */
  async guardarConsentimiento(consentimientoPlano) {
    const id = crearIdentificadorVinculo(consentimientoPlano?.titularId).valor;
    const respuesta = await this.apiClient.updateConsent(id, traducirConsentimientoAlTransporte(consentimientoPlano));
    const guardado = traducirConsentimientoAlDominio(respuesta, id);
    await this._guardarCache(CLAVE_CONSENTIMIENTO(id), guardado);
    return guardado;
  }
}

/** Instancia por defecto para la raíz de composición. */
export const identityApiAdapter = new IdentityApiAdapter();