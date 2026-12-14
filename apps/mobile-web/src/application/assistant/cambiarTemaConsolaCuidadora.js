/**
 * Caso de uso de preferencias visuales de Cuidadora, separado de UI y almacenamiento.
 * Valida tema e identidad antes de invocar el puerto que elige backend o respaldo local.
 */

import { crearIdentificadorVinculo, crearTemaVisual } from '../../domain/identity/valueObjects';

/**
 * Gestiona la preferencia visual de una Cuidadora mediante ThemePreferencePort.
 */
export class CambiarTemaConsolaCuidadora {
  /**
   * Inyecta el puerto de lectura y escritura de preferencias.
   * @param {{puertoPreferenciasTema: import('../ports/assistantPorts').ThemePreferencePort}} dependencias - Puerto de salida.
   */
  constructor({ puertoPreferenciasTema }) {
    if (!puertoPreferenciasTema?.obtenerPreferencias || !puertoPreferenciasTema?.guardarTema) {
      throw new TypeError('Se requiere ThemePreferencePort completo.');
    }
    this.puertoPreferenciasTema = puertoPreferenciasTema;
  }

  /**
   * Valida que el ID sea FAM y que el tema pertenezca al catálogo visual existente.
   * @param {{cuidadoraId: string, tema: string}} preferencia - Valores españoles de dominio.
   * @returns {Promise<object>} Preferencias actualizadas desde el puerto.
   */
  async ejecutar({ cuidadoraId, tema } = {}) {
    const identificador = crearIdentificadorVinculo(cuidadoraId);
    if (identificador.tipo !== 'Cuidadora') throw new TypeError('cuidadoraId debe cumplir FAM-XXXX.');
    const temaValidado = crearTemaVisual(tema);
    return this.puertoPreferenciasTema.guardarTema(cuidadoraId, temaValidado.valor);
  }

  /**
   * Consulta las preferencias ya almacenadas de la Cuidadora sin alterar el estado.
   * @param {string} cuidadoraId - Identificador español de la Cuidadora activa.
   * @returns {Promise<object>} Preferencias normalizadas por infraestructura.
   */
  async obtener(cuidadoraId) {
    const identificador = crearIdentificadorVinculo(cuidadoraId);
    if (identificador.tipo !== 'Cuidadora') throw new TypeError('cuidadoraId debe cumplir FAM-XXXX.');
    return this.puertoPreferenciasTema.obtenerPreferencias(cuidadoraId);
  }
}

/**
 * Fábrica funcional del caso de uso de tema para la raíz de composición.
 * @param {object} dependencias - Adaptador ThemePreferencePort.
 * @returns {CambiarTemaConsolaCuidadora} Caso de uso inyectado.
 */
export const crearCasoCambiarTemaConsolaCuidadora = (dependencias) => new CambiarTemaConsolaCuidadora(dependencias);
