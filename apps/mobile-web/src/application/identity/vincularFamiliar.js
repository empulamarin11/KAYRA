/**
 * Caso de uso: vincular una Portadora (RKY) con una Cuidadora (FAM) — pantallas 04 / 04B y 05.
 * Regla clave: el vínculo y el consentimiento se guardan JUNTOS dentro de una Unidad de Trabajo,
 * y los eventos se publican SOLO después de confirmar. Si algo falla, no queda nada a medias.
 */

import { crearIdentificadorVinculo } from '../../domain/identity/valueObjects';
import { crearPortadora, crearCuidadora, crearVinculoFamiliar } from '../../domain/identity/factories';

/**
 * Crea un VinculoFamiliar nuevo exigiendo ConsentimientoLOPDP vigente.
 */
export class VincularFamiliar {
  /**
   * @param {{
   *   unidadDeTrabajo: import('../ports/identityPorts').UnitOfWorkPort,
   *   publicadorEventos?: import('../ports/identityPorts').IdentityEventPublisherPort,
   * }} dependencias - Puertos de salida.
   */
  constructor({ unidadDeTrabajo, publicadorEventos = null }) {
    if (!unidadDeTrabajo?.ejecutar) throw new TypeError('Se requiere UnitOfWorkPort.');
    this.unidadDeTrabajo = unidadDeTrabajo;
    this.publicadorEventos = publicadorEventos;
  }

  /**
   * @param {{portadoraId: string, cuidadoraId: string, consentimiento?: object}} datos
   *   consentimiento: datos de la pantalla 05; si no llega, se usa el guardado de la Portadora.
   * @returns {Promise<Readonly<{vinculo: object, eventos: ReadonlyArray<object>, eventosPublicados: boolean}>>}
   * @throws {Error} Si los IDs no corresponden a cada rol, alguna persona no existe o falta consentimiento.
   */
  async ejecutar({ portadoraId, cuidadoraId, consentimiento } = {}) {
    // 1. Validar IDs antes de abrir la transacción.
    const idPortadora = crearIdentificadorVinculo(portadoraId);
    const idCuidadora = crearIdentificadorVinculo(cuidadoraId);
    if (idPortadora.tipo !== 'Portadora' || idCuidadora.tipo !== 'Cuidadora') {
      throw new Error('El vínculo requiere una Portadora RKY-XXXX y una Cuidadora FAM-XXXX.');
    }

    // 2. Todo dentro de una misma Unidad de Trabajo: se confirma junto o se revierte junto.
    const vinculo = await this.unidadDeTrabajo.ejecutar(async ({ identidad, consentimiento: repositorioConsentimiento }) => {
      const datosPortadora = await identidad.obtenerPersona(idPortadora.valor);
      const datosCuidadora = await identidad.obtenerPersona(idCuidadora.valor);
      if (!datosPortadora) throw new Error(`No existe la Portadora ${idPortadora.valor}.`);
      if (!datosCuidadora) throw new Error(`No existe la Cuidadora ${idCuidadora.valor}.`);

      const datosConsentimiento = consentimiento
        ?? await repositorioConsentimiento.obtenerConsentimiento(idPortadora.valor);
      if (!datosConsentimiento) throw new Error('La Portadora aún no tiene ConsentimientoLOPDP.');

      // El agregado valida el consentimiento exigido y registra VinculoFamiliarCreado.
      const nuevoVinculo = crearVinculoFamiliar({
        identificador: idPortadora.valor,
        portadora: crearPortadora({ ...datosPortadora, identificador: idPortadora.valor }),
        cuidadora: crearCuidadora({ ...datosCuidadora, identificador: idCuidadora.valor }),
        consentimiento: { titularId: idPortadora.valor, ...datosConsentimiento },
      });

      await repositorioConsentimiento.guardarConsentimiento(nuevoVinculo.consentimiento.aPlano());
      await identidad.guardarVinculo(nuevoVinculo);
      return nuevoVinculo;
    });

    // 3. Publicar eventos SOLO después de confirmar. Un fallo al publicar no deshace el vínculo.
    const eventos = vinculo.extraerEventos();
    let eventosPublicados = false;
    if (this.publicadorEventos?.publicar && eventos.length > 0) {
      try {
        await this.publicadorEventos.publicar(eventos);
        eventosPublicados = true;
      } catch {
        eventosPublicados = false;
      }
    }

    return Object.freeze({ vinculo, eventos, eventosPublicados });
  }
}