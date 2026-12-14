/**
 * Caso de uso del agregado CirculoCuidado: consulta o crea vínculos vía un puerto abstracto.
 * Solo usa portadoraId/cuidadoraId; la ACL adapta esos IDs al contrato de identidad externo.
 */

import { crearIdentificadorVinculo } from '../../domain/identity/valueObjects';

/**
 * Coordina operaciones públicas del círculo sin conocer endpoints ni almacenamiento local.
 */
export class GestionarCirculoCuidado {
  /**
   * Inyecta el puerto propietario de las operaciones del círculo.
   * @param {{puertoGestionCirculo: import('../ports/assistantPorts').CircleManagementPort}} dependencias - Puerto de salida.
   */
  constructor({ puertoGestionCirculo }) {
    if (!puertoGestionCirculo?.obtenerCirculo || !puertoGestionCirculo?.vincularPortadora) {
      throw new TypeError('Se requiere CircleManagementPort completo.');
    }
    this.puertoGestionCirculo = puertoGestionCirculo;
  }

  /**
   * Valida IDs RKY/FAM y ejecuta la consulta o vinculación solicitada.
   * @param {{operacion: 'consultar'|'vincular', portadoraId?: string, cuidadoraId?: string}} solicitud - Operación del círculo.
   * @returns {Promise<object>} Resultado del puerto en lenguaje de dominio.
   */
  async ejecutar({ operacion, portadoraId, cuidadoraId } = {}) {
    if (operacion === 'consultar') {
      const identificador = portadoraId || cuidadoraId;
      if (!identificador) throw new TypeError('La consulta requiere portadoraId o cuidadoraId.');
      crearIdentificadorVinculo(identificador);
      return this.puertoGestionCirculo.obtenerCirculo(identificador);
    }
    if (operacion === 'vincular') {
      if (!portadoraId || !cuidadoraId) throw new TypeError('La vinculación requiere ambos IDs del círculo.');
      const portadora = crearIdentificadorVinculo(portadoraId);
      const cuidadora = crearIdentificadorVinculo(cuidadoraId);
      if (portadora.tipo !== 'Portadora' || cuidadora.tipo !== 'Cuidadora') {
        throw new TypeError('portadoraId debe ser RKY y cuidadoraId debe ser FAM.');
      }
      return this.puertoGestionCirculo.vincularPortadora({ portadoraId, cuidadoraId });
    }
    throw new TypeError('La operación del círculo debe ser consultar o vincular.');
  }
}

/**
 * Fábrica funcional del caso de uso de administración del círculo.
 * @param {object} dependencias - Adaptador que implementa CircleManagementPort.
 * @returns {GestionarCirculoCuidado} Caso de uso inyectado.
 */
export const crearCasoGestionarCirculoCuidado = (dependencias) => new GestionarCirculoCuidado(dependencias);
