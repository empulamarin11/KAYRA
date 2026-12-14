/**
 * Caso de consulta de guías accesibles; usa el puerto para alternar backend y respaldo local.
 * El rol permanece español hasta el adaptador primario.
 */

import { normalizarRolAsistente } from '../../domain/assistant/valueObjects';

/**
 * Consulta una guía de dominio sin acoplar la presentación a rutas REST.
 */
export class ObtenerGuiaAsistente {
  /**
   * Inyecta el puerto que obtiene la guía remota o su alternativa local.
   * @param {{puertoAsistente: import('../ports/assistantPorts').AssistantGatewayPort}} dependencias - Puerto de salida.
   */
  constructor({ puertoAsistente }) {
    if (!puertoAsistente?.obtenerGuia) throw new TypeError('Se requiere AssistantGatewayPort.');
    this.puertoAsistente = puertoAsistente;
  }

  /**
   * Valida el rol de dominio antes de consultar la guía para evitar entradas externas sin ACL.
   * @param {'Portadora'|'Cuidadora'} rolEntrada - Rol español de la persona activa.
   * @returns {Promise<ReadonlyArray<object>>} Pasos de guía ya traducidos al dominio.
   */
  async ejecutar(rolEntrada) {
    const rol = normalizarRolAsistente(rolEntrada);
    const pasos = await this.puertoAsistente.obtenerGuia(rol);
    if (!Array.isArray(pasos) || pasos.some((paso, indice) => paso.numero !== indice + 1)) {
      throw new TypeError('La guía debe incluir pasos ordenados desde el número uno.');
    }
    return Object.freeze([...pasos]);
  }
}

/**
 * Fábrica funcional del caso de consulta para la composición hexagonal.
 * @param {object} dependencias - Adaptador que implementa AssistantGatewayPort.
 * @returns {ObtenerGuiaAsistente} Caso de uso listo para la capa de presentación.
 */
export const crearCasoObtenerGuiaAsistente = (dependencias) => new ObtenerGuiaAsistente(dependencias);
