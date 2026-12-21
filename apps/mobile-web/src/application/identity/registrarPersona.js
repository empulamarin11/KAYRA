/**
 * Caso de uso: registrar una Portadora o una Cuidadora (pantalla 03 Perfil y respaldo).
 * Valida los datos con el dominio, delega la persistencia al puerto y devuelve la persona
 * construida con sus objetos de valor. No conoce HTTP, React ni almacenamiento.
 */

import { crearRolVinculo, crearNombrePersona, crearTemaVisual, TEMA_VISUAL_POR_DEFECTO } from '../../domain/identity/valueObjects';
import { crearPortadora, crearCuidadora } from '../../domain/identity/factories';

/**
 * Registra una persona nueva usando únicamente IdentityRepositoryPort.
 */
export class RegistrarPersona {
  /**
   * @param {{repositorioIdentidad: import('../ports/identityPorts').IdentityRepositoryPort}} dependencias - Puerto de salida.
   */
  constructor({ repositorioIdentidad }) {
    if (!repositorioIdentidad?.registrarPersona) throw new TypeError('Se requiere IdentityRepositoryPort.');
    this.repositorioIdentidad = repositorioIdentidad;
  }

  /**
   * @param {{rol: 'Portadora'|'Cuidadora', nombre: string, relacion?: string, temaVisual?: string}} datos - Datos del formulario.
   * @returns {Promise<Readonly<{rol: string, persona: Readonly<object>}>>} Persona registrada y validada.
   * @throws {Error} Si los datos no cumplen el dominio o el ID devuelto no corresponde al rol.
   */
  async ejecutar({ rol, nombre, relacion, temaVisual } = {}) {
    // 1. Validar ANTES de llamar a la infraestructura.
    const rolValido = crearRolVinculo(rol).valor;
    const nombreValido = crearNombrePersona(nombre).valor;
    const temaValido = crearTemaVisual(temaVisual || TEMA_VISUAL_POR_DEFECTO).valor;

    // 2. Persistir mediante el puerto (el adaptador asigna el IdentificadorVinculo).
    const registrada = await this.repositorioIdentidad.registrarPersona({
      rol: rolValido,
      nombre: nombreValido,
      relacion: rolValido === 'Cuidadora' ? String(relacion ?? '').trim() : '',
      temaVisual: temaValido,
    });
    if (!registrada?.identificador) throw new Error('El registro no devolvió un IdentificadorVinculo.');

    // 3. Reconstruir en el dominio: comprueba que el ID corresponde al rol (RKY / FAM).
    const datosPersona = {
      identificador: registrada.identificador,
      nombre: registrada.nombre || nombreValido,
      temaVisual: registrada.temaVisual || temaValido,
    };
    const persona = rolValido === 'Portadora'
      ? crearPortadora(datosPersona)
      : crearCuidadora({ ...datosPersona, relacion: registrada.relacion ?? relacion });

    return Object.freeze({ rol: rolValido, persona });
  }
}