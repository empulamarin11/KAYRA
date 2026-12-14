/**
 * Caso B3 para incorporar una nueva Portadora al círculo de una Cuidadora.
 * Mantiene los IDs españoles en aplicación y deja la serialización a infraestructura.
 */

import { crearIdentificadorVinculo } from '../../domain/identity/valueObjects';
import { crearPortadora } from '../../domain/identity/factories';

/**
 * Vincula una identidad RKY nueva usando exclusivamente el puerto de gestión del círculo.
 */
export class VincularNuevaPortadoraB3 {
  /**
   * Inyecta el puerto que concreta la vinculación local o remota.
   * @param {{puertoGestionCirculo: import('../ports/assistantPorts').CircleManagementPort}} dependencias - Puerto de salida.
   */
  constructor({ puertoGestionCirculo }) {
    if (!puertoGestionCirculo?.vincularPortadora) throw new TypeError('Se requiere CircleManagementPort.');
    this.puertoGestionCirculo = puertoGestionCirculo;
  }

  /**
   * Protege los prefijos de identidad y delega la persistencia de la relación Portadora-Cuidadora.
   * @param {{portadoraId: string, cuidadoraId: string, nombre?: string, temaVisual?: string}} datos - Datos españoles de alta.
   * @returns {Promise<Readonly<object>>} Vínculo y Portadora validados.
   */
  async ejecutar({ portadoraId, cuidadoraId, nombre, temaVisual } = {}) {
    const identificadorPortadora = crearIdentificadorVinculo(portadoraId);
    const identificadorCuidadora = crearIdentificadorVinculo(cuidadoraId);
    if (identificadorPortadora.tipo !== 'Portadora' || identificadorCuidadora.tipo !== 'Cuidadora') {
      throw new TypeError('La nueva Portadora requiere RKY-XXXX y su Cuidadora requiere FAM-XXXX.');
    }
    const portadora = nombre
      ? crearPortadora({ identificador: portadoraId, nombre, temaVisual })
      : Object.freeze({ identificador: identificadorPortadora, nombre: null });
    const vinculo = await this.puertoGestionCirculo.vincularPortadora({ portadoraId, cuidadoraId });
    return Object.freeze({ flujo: 'B3', portadora, vinculo });
  }
}

/**
 * Fábrica funcional del caso B3 para la composición de dependencias.
 * @param {object} dependencias - Adaptador CircleManagementPort.
 * @returns {VincularNuevaPortadoraB3} Caso de uso preparado.
 */
export const crearCasoVincularNuevaPortadoraB3 = (dependencias) => new VincularNuevaPortadoraB3(dependencias);
