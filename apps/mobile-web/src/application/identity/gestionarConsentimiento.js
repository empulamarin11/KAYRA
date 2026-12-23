/**
 * Caso de uso: gestionar el ConsentimientoLOPDP por finalidad (pantalla 05 Tu privacidad y A4).
 * Permite consultar, otorgar y revocar cada finalidad por separado.
 * Guarda primero y publica los eventos DESPUÉS; un fallo al publicar no deshace lo guardado.
 */

import { crearIdentificadorVinculo, crearFinalidadConsentimiento } from '../../domain/identity/valueObjects';
import { crearConsentimientoLOPDP } from '../../domain/identity/factories';
import { ConsentimientoActualizado, ConsentimientoRevocado } from '../../domain/identity/events';

/**
 * Consulta, otorga y revoca finalidades del ConsentimientoLOPDP de una persona.
 */
export class GestionarConsentimiento {
  /**
   * @param {{
   *   repositorioConsentimiento: import('../ports/identityPorts').ConsentRepositoryPort,
   *   publicadorEventos?: import('../ports/identityPorts').IdentityEventPublisherPort,
   * }} dependencias - Puertos de salida.
   */
  constructor({ repositorioConsentimiento, publicadorEventos = null }) {
    if (!repositorioConsentimiento?.obtenerConsentimiento || !repositorioConsentimiento?.guardarConsentimiento) {
      throw new TypeError('Se requiere ConsentRepositoryPort.');
    }
    this.repositorioConsentimiento = repositorioConsentimiento;
    this.publicadorEventos = publicadorEventos;
  }

  /** Carga el consentimiento guardado o crea uno vacío (todo "no_otorgado"). */
  async _cargar(titularId) {
    const id = crearIdentificadorVinculo(titularId).valor;
    const datos = await this.repositorioConsentimiento.obtenerConsentimiento(id);
    return crearConsentimientoLOPDP(datos
      ? { titularId: id, ...datos, id: datos.id || `CONS-${id}` }
      : { id: `CONS-${id}`, titularId: id });
  }

  async _publicar(eventos) {
    if (!this.publicadorEventos?.publicar || eventos.length === 0) return false;
    try {
      await this.publicadorEventos.publicar(eventos);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Estado actual de todas las finalidades.
   * @param {{titularId: string}} datos
   * @returns {Promise<Readonly<object>>} Consentimiento plano e inmutable.
   */
  async consultar({ titularId } = {}) {
    return (await this._cargar(titularId)).aPlano();
  }

  /**
   * Otorga una o varias finalidades (por ejemplo, al aceptar la pantalla 05).
   * @param {{titularId: string, finalidades: string[]}} datos
   * @returns {Promise<Readonly<{consentimiento: object, eventos: ReadonlyArray<object>, eventosPublicados: boolean}>>}
   */
  async otorgar({ titularId, finalidades = [] } = {}) {
    if (!Array.isArray(finalidades) || finalidades.length === 0) throw new Error('Indica al menos una finalidad a otorgar.');
    const validas = finalidades.map((finalidad) => crearFinalidadConsentimiento(finalidad).valor);
    const consentimiento = await this._cargar(titularId);

    validas.forEach((finalidad) => consentimiento.otorgar(finalidad));
    await this.repositorioConsentimiento.guardarConsentimiento(consentimiento.aPlano());

    const eventos = Object.freeze(validas.map((finalidad) => ConsentimientoActualizado({
      consentimientoId: consentimiento.id,
      titularId: consentimiento.titularId,
      finalidad,
      estado: consentimiento.estadoDe(finalidad),
      versionTexto: consentimiento.version,
    })));
    const eventosPublicados = await this._publicar(eventos);
    return Object.freeze({ consentimiento: consentimiento.aPlano(), eventos, eventosPublicados });
  }

  /**
   * Revoca finalidades. Sin lista, revoca todas. Revocar una no afecta a las demás.
   * @param {{titularId: string, finalidades?: string[]}} datos
   * @returns {Promise<Readonly<{consentimiento: object, eventos: ReadonlyArray<object>, eventosPublicados: boolean}>>}
   */
  async revocar({ titularId, finalidades } = {}) {
    const consentimiento = await this._cargar(titularId);
    const revocadas = Array.isArray(finalidades) && finalidades.length > 0
      ? finalidades.flatMap((finalidad) => consentimiento.revocar(finalidad))
      : consentimiento.revocar();

    await this.repositorioConsentimiento.guardarConsentimiento(consentimiento.aPlano());

    const eventos = Object.freeze([ConsentimientoRevocado({
      consentimientoId: consentimiento.id,
      titularId: consentimiento.titularId,
      finalidades: revocadas,
    })]);
    const eventosPublicados = await this._publicar(eventos);
    return Object.freeze({ consentimiento: consentimiento.aPlano(), eventos, eventosPublicados });
  }
}