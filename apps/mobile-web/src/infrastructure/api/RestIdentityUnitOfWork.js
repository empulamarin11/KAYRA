/**
 * Unidad de Trabajo de identidad sobre REST. Implementa UnitOfWorkPort.
 * El backend REST no tiene transacciones, así que:
 *  - Las LECTURAS van directo al adaptador.
 *  - Las ESCRITURAS se guardan en memoria y solo se envían si la operación termina sin errores.
 *  - Si la operación falla, no se envía nada (equivale a un rollback).
 *  - Si falla un envío a mitad, se intenta restaurar el consentimiento anterior (compensación).
 */

import { identityApiAdapter } from './IdentityApiAdapter';

/**
 * UoW que agrupa vínculo y consentimiento para confirmarlos juntos.
 */
export class RestIdentityUnitOfWork {
  /**
   * @param {{adaptador?: object}} dependencias - Implementación de IdentityRepositoryPort + ConsentRepositoryPort.
   */
  constructor({ adaptador = identityApiAdapter } = {}) {
    if (!adaptador?.guardarVinculo || !adaptador?.guardarConsentimiento) {
      throw new TypeError('La Unidad de Trabajo requiere el adaptador de identidad.');
    }
    this.adaptador = adaptador;
  }

  /**
   * Ejecuta la operación con repositorios transaccionales y confirma al final.
   * @param {(repositorios: {identidad: object, consentimiento: object}) => Promise<unknown>} operacion
   * @returns {Promise<unknown>} Resultado de la operación si todo se confirmó.
   */
  async ejecutar(operacion) {
    if (typeof operacion !== 'function') throw new TypeError('La Unidad de Trabajo requiere una operación.');
    const pendientes = [];
    const adaptador = this.adaptador;

    const identidad = Object.freeze({
      registrarPersona: (datos) => adaptador.registrarPersona(datos),
      obtenerPersona: (id) => adaptador.obtenerPersona(id),
      obtenerVinculo: (id) => adaptador.obtenerVinculo(id),
      guardarVinculo: async (vinculo) => { pendientes.push({ tipo: 'vinculo', datos: vinculo }); },
    });
    const consentimiento = Object.freeze({
      obtenerConsentimiento: (id) => adaptador.obtenerConsentimiento(id),
      guardarConsentimiento: async (plano) => { pendientes.push({ tipo: 'consentimiento', datos: plano }); },
    });

    // 1. Si la operación falla, "pendientes" se descarta: no se envió nada al backend.
    const resultado = await operacion({ identidad, consentimiento });

    // 2. Confirmar: primero consentimiento, luego vínculo (el vínculo exige consentimiento vigente).
    const ordenados = [
      ...pendientes.filter((p) => p.tipo === 'consentimiento'),
      ...pendientes.filter((p) => p.tipo === 'vinculo'),
    ];
    const anteriores = [];
    try {
      for (const pendiente of ordenados) {
        if (pendiente.tipo === 'consentimiento') {
          let previo = null;
          try {
            previo = await adaptador.obtenerConsentimiento(pendiente.datos.titularId);
          } catch {
            previo = null;
          }
          await adaptador.guardarConsentimiento(pendiente.datos);
          anteriores.push(previo);
        } else {
          await adaptador.guardarVinculo(pendiente.datos);
        }
      }
    } catch (error) {
      // 3. Compensación: devolver el consentimiento a como estaba antes.
      for (const previo of anteriores.reverse()) {
        if (!previo?.titularId) continue;
        try {
          await adaptador.guardarConsentimiento(previo);
        } catch {
          // Si tampoco se puede restaurar, el error original igual se informa.
        }
      }
      throw error;
    }
    return resultado;
  }
}

/** Instancia por defecto para la raíz de composición. */
export const restIdentityUnitOfWork = new RestIdentityUnitOfWork();