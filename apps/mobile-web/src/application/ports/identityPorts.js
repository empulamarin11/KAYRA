/**
 * Puertos de salida de la capa de aplicación para el contexto de identidad.
 * Son contratos JavaScript puros: los casos de uso dependen de ellos y los adaptadores
 * REST / almacenamiento local los implementan en infraestructura.
 */

// El contrato de tema visual ya existe (consola B3). Se reutiliza para no tener dos contratos distintos.
export { ThemePreferencePort } from './assistantPorts';

/** Lanza un error claro cuando un adaptador no implementó un método del puerto. */
const noImplementado = (puerto, metodo) => {
  throw new Error(`${puerto}.${metodo} debe implementarse en infraestructura.`);
};

/**
 * Puerto para guardar y recuperar Portadoras, Cuidadoras y VinculoFamiliar.
 */
export class IdentityRepositoryPort {
  /** Registra una Portadora o Cuidadora nueva y devuelve su identidad con IdentificadorVinculo. */
  async registrarPersona() { noImplementado('IdentityRepositoryPort', 'registrarPersona'); }

  /** Obtiene una Portadora o Cuidadora por su IdentificadorVinculo (RKY-XXXX / FAM-XXXX). */
  async obtenerPersona() { noImplementado('IdentityRepositoryPort', 'obtenerPersona'); }

  /** Obtiene un VinculoFamiliar ya existente (reconstruido, sin eventos). */
  async obtenerVinculo() { noImplementado('IdentityRepositoryPort', 'obtenerVinculo'); }

  /** Guarda un VinculoFamiliar nuevo o modificado. */
  async guardarVinculo() { noImplementado('IdentityRepositoryPort', 'guardarVinculo'); }
}

/**
 * Puerto para leer y persistir el ConsentimientoLOPDP por finalidad.
 */
export class ConsentRepositoryPort {
  /** Obtiene el consentimiento vigente de una persona por su IdentificadorVinculo. */
  async obtenerConsentimiento() { noImplementado('ConsentRepositoryPort', 'obtenerConsentimiento'); }

  /** Guarda el estado completo del consentimiento (todas sus finalidades). */
  async guardarConsentimiento() { noImplementado('ConsentRepositoryPort', 'guardarConsentimiento'); }
}

/**
 * Puerto del proveedor de identidad. Hoy lo implementa el acceso rápido demo;
 * mañana puede ser un proveedor real sin tocar los casos de uso.
 */
export class IdentityProviderPort {
  /** Inicia sesión demo por rol (Portadora / Cuidadora) sin validar contraseñas reales. */
  async iniciarSesionDemo() { noImplementado('IdentityProviderPort', 'iniciarSesionDemo'); }

  /** Cierra la sesión actual. */
  async cerrarSesion() { noImplementado('IdentityProviderPort', 'cerrarSesion'); }

  /** Devuelve la sesión actual o null si no hay ninguna. */
  async obtenerSesionActual() { noImplementado('IdentityProviderPort', 'obtenerSesionActual'); }
}

/**
 * Unidad de trabajo: agrupa cambios de vínculo y consentimiento para que
 * se confirmen juntos o no se confirme ninguno.
 */
export class UnitOfWorkPort {
  /**
   * Ejecuta una operación dentro de una misma transacción.
   * @param {(repositorios: {identidad: IdentityRepositoryPort, consentimiento: ConsentRepositoryPort}) => Promise<unknown>} operacion
   * @returns {Promise<unknown>} Resultado de la operación si todo se confirmó.
   */
  async ejecutar() { noImplementado('UnitOfWorkPort', 'ejecutar'); }
}

/**
 * Puerto para publicar eventos de dominio DESPUÉS de guardar (WebSocket, cola, etc.).
 */
export class IdentityEventPublisherPort {
  /** Publica una lista de eventos inmutables de identidad. */
  async publicar() { noImplementado('IdentityEventPublisherPort', 'publicar'); }
}