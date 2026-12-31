/**
 * Value Objects puros del asistente: validan el vocabulario español y congelan datos.
 * Esta capa no importa React, Expo, REST ni almacenamiento.
 */

/** Catálogo inmutable de roles del Lenguaje Ubicuo, independiente del transporte inglés. */
export const ROLES_ASISTENTE = Object.freeze({
  PORTADORA: 'Portadora',
  CUIDADORA: 'Cuidadora',
});

/**
 * Catálogo cerrado de intenciones que el asistente puede interpretar por rol.
 * El agregado comprueba permisos; la ACL nunca amplía estos conjuntos.
 */
export const COMANDOS_POR_ROL = Object.freeze({
  // El abrazo y el beso virtuales son acciones afectivas disponibles en A1 y B1 para ambas personas.
  Portadora: Object.freeze(['VOLVER_A_CASA', 'NECESITO_CALMA', 'AVISAR_CIRCULO', 'MODO_SILENCIOSO', 'ENVIAR_ABRAZO', 'ENVIAR_BESO']),
  Cuidadora: Object.freeze(['VER_UBICACION', 'ENVIAR_ABRAZO', 'ENVIAR_BESO', 'REVISAR_SOLICITUDES', 'SOLICITAR_LLAMADA']),
});

/**
 * Normaliza únicamente roles españoles para evitar que el transporte se filtre al dominio.
 * @param {unknown} rol - Rol ya expresado en el Lenguaje Ubicuo.
 * @returns {'Portadora'|'Cuidadora'} Rol normalizado.
 * @throws {TypeError} Si el rol no forma parte del modelo de dominio.
 */
export const normalizarRolAsistente = (rol) => {
  if (rol === ROLES_ASISTENTE.PORTADORA || rol === ROLES_ASISTENTE.CUIDADORA) return rol;
  throw new TypeError('El rol del asistente debe ser Portadora o Cuidadora.');
};

/**
 * Copia recursivamente parámetros JSON y congela cada nivel para proteger la inmutabilidad.
 * @param {unknown} valor - Valor que llega al Value Object desde una fábrica de dominio.
 * @param {WeakSet<object>} visitados - Referencias del recorrido para rechazar ciclos.
 * @returns {unknown} Valor independiente e inmutable.
 */
const copiarYCongelar = (valor, visitados = new WeakSet()) => {
  if (valor === null || ['string', 'boolean'].includes(typeof valor)) return valor;
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor;
  if (typeof valor !== 'object') throw new TypeError('Los parámetros deben contener valores JSON simples.');
  if (visitados.has(valor)) throw new TypeError('Los parámetros no pueden contener referencias circulares.');
  visitados.add(valor);
  let copia;
  if (Array.isArray(valor)) {
    copia = valor.map((elemento) => copiarYCongelar(elemento, visitados));
  } else {
    const prototipo = Object.getPrototypeOf(valor);
    if (prototipo !== Object.prototype && prototipo !== null) {
      throw new TypeError('Los parámetros deben ser objetos JSON simples.');
    }
    copia = Object.fromEntries(Object.entries(valor).map(([clave, elemento]) => [clave, copiarYCongelar(elemento, visitados)]));
  }
  visitados.delete(valor);
  return Object.freeze(copia);
};

/**
 * Value Object ComandoAccesible, inmutable y ajeno a nombres de transporte.
 * @param {{rol: string, intencion: string, parametros?: object, portadoraId?: string|null, cuidadoraId?: string|null}} datos - Datos españoles del comando.
 */
export class ComandoAccesible {
  /**
   * Valida la forma del comando y congela rol, intención, parámetros e identidades de contexto.
   * @param {{rol: string, intencion: string, parametros?: object, portadoraId?: string|null, cuidadoraId?: string|null}} datos - Entrada interna de dominio.
   */
  constructor({ rol, intencion, parametros = {}, portadoraId = null, cuidadoraId = null }) {
    this.rol = normalizarRolAsistente(rol);
    this.intencion = String(intencion ?? '').trim().toUpperCase();
    if (!this.intencion) throw new TypeError('ComandoAccesible requiere una intención.');
    if (!parametros || typeof parametros !== 'object' || Array.isArray(parametros)) {
      throw new TypeError('Los parámetros del comando deben ser un objeto.');
    }
    // La copia recursiva impide que una vista o un adaptador muten el comando ya creado.
    this.parametros = copiarYCongelar(parametros);
    this.portadoraId = portadoraId === null ? null : String(portadoraId).trim().toUpperCase();
    this.cuidadoraId = cuidadoraId === null ? null : String(cuidadoraId).trim().toUpperCase();
    Object.freeze(this);
  }
}

/**
 * Crea una respuesta accesible inmutable que la aplicación puede presentar sin traducir el dominio.
 * @param {{reconocida: boolean, mensaje: string, accion?: string|null}} datos - Resultado en español.
 * @returns {Readonly<object>} Value Object de respuesta.
 */
export const crearRespuestaAccesible = ({ reconocida, mensaje, accion = null }) => {
  if (typeof reconocida !== 'boolean' || !String(mensaje ?? '').trim()) {
    throw new TypeError('La respuesta requiere un estado y un mensaje accesible.');
  }
  return Object.freeze({ reconocida, mensaje: String(mensaje).trim(), accion });
};

/**
 * Crea un paso de guía secuencial con texto presentable por lector de pantalla.
 * @param {{numero: number, titulo: string, instruccion: string}} datos - Contenido del paso en español.
 * @returns {Readonly<object>} Paso de guía validado e inmutable.
 */
export const crearPasoGuiaAccesible = ({ numero, titulo, instruccion }) => {
  if (!Number.isInteger(numero) || numero < 1 || !String(titulo ?? '').trim() || !String(instruccion ?? '').trim()) {
    throw new TypeError('Cada paso requiere número positivo, título e instrucción.');
  }
  return Object.freeze({ numero, titulo: String(titulo).trim(), instruccion: String(instruccion).trim() });
};
