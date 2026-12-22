/**
 * Caso de uso: acceso rápido demo (pantalla 02 Iniciar sesión).
 * Conserva el login demo actual SIN inventar validación de contraseñas.
 * Valida el IdentificadorVinculo y delega en IdentityProviderPort; no conoce HTTP ni React.
 */

import { crearIdentificadorVinculo, crearNombrePersona } from '../../domain/identity/valueObjects';

/**
 * Inicia sesión demo con el ID de una Portadora (RKY-XXXX) o Cuidadora (FAM-XXXX).
 */
export class IniciarSesionDemo {
  /**
   * @param {{proveedorIdentidad: import('../ports/identityPorts').IdentityProviderPort}} dependencias - Puerto de salida.
   */
  constructor({ proveedorIdentidad }) {
    if (!proveedorIdentidad?.iniciarSesionDemo) throw new TypeError('Se requiere IdentityProviderPort.');
    this.proveedorIdentidad = proveedorIdentidad;
  }

  /**
   * @param {{identificador: string}} datos - ID demo elegido en la pantalla.
   * @returns {Promise<Readonly<{rol: 'Portadora'|'Cuidadora', identificador: string, nombre: string|null, vinculadoCon: string|null}>>}
   * @throws {Error} Si el ID no es válido o la sesión devuelta no corresponde a ese ID.
   */
  async ejecutar({ identificador } = {}) {
    // 1. Validar el ID antes de llamar al proveedor.
    const id = crearIdentificadorVinculo(identificador);

    // 2. Delegar en el proveedor de identidad (hoy: endpoint demo).
    const sesion = await this.proveedorIdentidad.iniciarSesionDemo({ identificador: id.valor });
    if (!sesion) throw new Error('No se pudo iniciar la sesión demo.');

    // 3. Proteger la regla del dominio: el rol lo decide el prefijo del ID (RKY / FAM).
    const idSesion = crearIdentificadorVinculo(sesion.identificador || id.valor);
    if (idSesion.valor !== id.valor) throw new Error('La sesión devuelta no corresponde al ID elegido.');

    const vinculadoCon = sesion.vinculadoCon ? crearIdentificadorVinculo(sesion.vinculadoCon).valor : null;
    let nombre = null;
    try {
      nombre = sesion.nombre ? crearNombrePersona(sesion.nombre).valor : null;
    } catch {
      nombre = null; // un nombre raro del servidor no debe impedir el acceso demo
    }

    return Object.freeze({
      rol: idSesion.tipo,
      identificador: idSesion.valor,
      nombre,
      vinculadoCon,
    });
  }
}