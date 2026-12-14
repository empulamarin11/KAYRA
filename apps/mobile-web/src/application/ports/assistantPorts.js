/**
 * Puertos de salida de la capa de aplicación para asistente, círculo y preferencias.
 * Son contratos JavaScript puros; los adaptadores REST/local los implementan en infraestructura.
 */

/**
 * Puerto para interpretar comandos y consultar guías o registrar avisos del asistente.
 */
export class AssistantGatewayPort {
  /** Indica que una implementación debe enviar o resolver localmente un comando validado. */
  async interpretarComando() {
    throw new Error('AssistantGatewayPort.interpretarComando debe implementarse en infraestructura.');
  }

  /** Indica que una implementación debe obtener la guía traducida para el rol. */
  async obtenerGuia() {
    throw new Error('AssistantGatewayPort.obtenerGuia debe implementarse en infraestructura.');
  }

  /** Indica que una implementación debe registrar un aviso rápido en la red del círculo. */
  async registrarAvisoRapido() {
    throw new Error('AssistantGatewayPort.registrarAvisoRapido debe implementarse en infraestructura.');
  }
}

/**
 * Puerto para consultar y modificar vínculos del agregado CirculoCuidado.
 */
export class CircleManagementPort {
  /** Obtiene los miembros de un círculo a partir de una identidad en español. */
  async obtenerCirculo() {
    throw new Error('CircleManagementPort.obtenerCirculo debe implementarse en infraestructura.');
  }

  /** Vincula una Portadora y una Cuidadora usando IDs del Lenguaje Ubicuo. */
  async vincularPortadora() {
    throw new Error('CircleManagementPort.vincularPortadora debe implementarse en infraestructura.');
  }
}

/**
 * Puerto para leer y persistir la preferencia visual de una Cuidadora.
 */
export class ThemePreferencePort {
  /** Obtiene preferencias visuales por la identidad española de la Cuidadora. */
  async obtenerPreferencias() {
    throw new Error('ThemePreferencePort.obtenerPreferencias debe implementarse en infraestructura.');
  }

  /** Persiste un tema ya validado por el caso de uso y el dominio. */
  async guardarTema() {
    throw new Error('ThemePreferencePort.guardarTema debe implementarse en infraestructura.');
  }
}
