/**
 * ACL del asistente: traduce REST/WebSocket inglés a vocabulario español y viceversa.
 * Esta infraestructura mantiene fuera del dominio role, unique_id, carrier_id y caregiver_id.
 */

import { crearPasoGuiaAccesible, crearRespuestaAccesible } from '../../domain/assistant/valueObjects';
import { ComandoAccesibleInterpretado, ComandoRechazado } from '../../domain/assistant/domainEvents';

/** Conversión de roles de transporte a roles del Lenguaje Ubicuo. */
const rolesAlDominio = Object.freeze({ carrier: 'Portadora', caregiver: 'Cuidadora' });
/** Conversión inversa para solicitudes REST que conservan el contrato histórico. */
const rolesAlTransporte = Object.freeze({ Portadora: 'carrier', Cuidadora: 'caregiver' });

/** Mapea claves JSON heredadas a propiedades usadas por dominio y aplicación. */
const clavesAlDominio = Object.freeze({
  role: 'rol',
  carrier_id: 'portadoraId',
  caregiver_id: 'cuidadoraId',
  carrier: 'portadora',
  caregiver: 'cuidadora',
  unique_id: 'identificador',
  full_name: 'nombre',
  relationship: 'relacion',
  theme: 'tema',
  message: 'mensaje',
  recognized: 'reconocida',
  action: 'accion',
  steps: 'pasos',
  step: 'numero',
  title: 'titulo',
  instruction: 'instruccion',
  registered: 'registrado',
  event: 'evento',
  reason: 'motivo',
});

/** Mapea propiedades españolas de regreso a las claves conocidas por los endpoints. */
const clavesAlTransporte = Object.freeze({
  rol: 'role',
  portadoraId: 'carrier_id',
  cuidadoraId: 'caregiver_id',
  portadora: 'carrier',
  cuidadora: 'caregiver',
  identificador: 'unique_id',
  nombre: 'full_name',
  relacion: 'relationship',
  tema: 'theme',
  mensaje: 'message',
});

/**
 * Convierte valores role externos, sin alterar los roles ya españoles.
 * @param {unknown} valor - Valor recibido del endpoint o del WebSocket.
 * @returns {unknown} Rol español o valor original si no es un rol conocido.
 */
const traducirValorRol = (valor) => (typeof valor === 'string' ? rolesAlDominio[valor.toLowerCase()] || valor : valor);

/**
 * Traduce recursivamente nombres y valores de un DTO externo al Lenguaje Ubicuo.
 * @param {unknown} payload - JSON REST/WS que usa campos ingleses históricos.
 * @param {string|null} clavePadre - Contexto necesario para traducir identificadores anidados.
 * @returns {unknown} Estructura nueva con propiedades españolas.
 */
const traducirObjetoAlDominio = (payload, clavePadre = null) => {
  if (Array.isArray(payload)) return payload.map((elemento) => traducirObjetoAlDominio(elemento, clavePadre));
  if (!payload || typeof payload !== 'object') return payload;
  return Object.fromEntries(Object.entries(payload).map(([clave, valor]) => {
    const claveDominio = clavesAlDominio[clave] || clave;
    let valorDominio = traducirObjetoAlDominio(valor, clave);
    if (clave === 'role') valorDominio = traducirValorRol(valor);
    if (clave === 'unique_id' && clavePadre === null && typeof valor === 'string') {
      const prefijo = valor.toUpperCase().slice(0, 3);
      if (prefijo === 'RKY') return ['portadoraId', valor];
      if (prefijo === 'FAM') return ['cuidadoraId', valor];
    }
    return [claveDominio, valorDominio];
  }));
};

/**
 * Traduce un DTO HTTP completo a propiedades españolas sin mutar el objeto original.
 * @param {object} payload - Cuerpo JSON REST.
 * @returns {object} Copia traducida para la capa de aplicación.
 */
export const traducirPayloadRestAlDominio = (payload) => traducirObjetoAlDominio(payload);

/**
 * Traduce un mensaje publicado por WebSocket al mismo lenguaje que los DTO REST.
 * @param {object} eventoTransporte - Sobre del WebSocket con claves heredadas.
 * @returns {object} Evento nuevo con campos role/ID ya expresados en español.
 */
export const traducirEventoWebSocketAlDominio = (eventoTransporte) => traducirObjetoAlDominio(eventoTransporte);

/**
 * Traduce un objeto español a su forma REST/WS histórica sin modificarlo.
 * @param {unknown} payload - Objeto interno que contiene nombres españoles.
 * @returns {unknown} Copia serializable con nombres externos ingleses.
 */
const traducirObjetoAlTransporte = (payload) => {
  if (Array.isArray(payload)) return payload.map(traducirObjetoAlTransporte);
  if (!payload || typeof payload !== 'object') return payload;
  return Object.fromEntries(Object.entries(payload).map(([clave, valor]) => {
    const claveTransporte = clavesAlTransporte[clave] || clave;
    let valorTransporte = traducirObjetoAlTransporte(valor);
    if (clave === 'rol') valorTransporte = rolesAlTransporte[valor] || valor;
    return [claveTransporte, valorTransporte];
  }));
};

/**
 * Traduce carga del dominio a nombres de transporte para publicar por REST o WebSocket.
 * @param {object} payload - Datos españoles de aplicación/dominio.
 * @returns {object} Copia con contrato externo en inglés.
 */
export const traducirPayloadDominioAlTransporte = (payload) => traducirObjetoAlTransporte(payload);

/**
 * Convierte un comando español al esquema del endpoint POST /assistant/commands.
 * @param {{rol: string, intencion: string, parametros: object, portadoraId?: string|null, cuidadoraId?: string|null}} comando - Value Object del dominio.
 * @returns {object} DTO con role, unique_id, intencion y parametros.
 */
export const traducirComandoAlTransporte = (comando) => {
  const payload = {
    role: rolesAlTransporte[comando.rol],
    intencion: comando.intencion,
    parametros: traducirObjetoAlTransporte(comando.parametros),
  };
  const identificador = comando.rol === 'Portadora' ? comando.portadoraId : comando.cuidadoraId;
  if (identificador) payload.unique_id = identificador;
  return payload;
};

/**
 * Traduce la respuesta del router assistant a eventos y respuesta accesible de dominio.
 * @param {object} payload - DTO response o HTTPException.detail del endpoint.
 * @returns {Readonly<object>} Resultado de aplicación inmutable y sanitizado.
 */
export const traducirRespuestaComandoAlDominio = (payload) => {
  const detalle = payload?.detail && typeof payload.detail === 'object' ? payload.detail : payload;
  const rol = traducirValorRol(detalle?.role) || 'Portadora';
  const intencion = String(detalle?.command || 'COMANDO_DESCONOCIDO');
  const reconocida = Boolean(detalle?.recognized);
  const eventoTransporte = detalle?.event || {};
  const evento = reconocida
    ? ComandoAccesibleInterpretado({ rol, intencion })
    : ComandoRechazado({ rol, intencion, motivo: eventoTransporte.reason || 'comando_rechazado' });
  const respuesta = crearRespuestaAccesible({
    reconocida,
    mensaje: detalle?.message || 'No se pudo interpretar el comando.',
    accion: detalle?.action || null,
  });
  return Object.freeze({ evento, respuesta });
};

/**
 * Convierte el contrato externo de guía a pasos inmutables de dominio.
 * @param {object} payload - Respuesta del endpoint /assistant/guides/{rol}.
 * @returns {ReadonlyArray<Readonly<object>>} Guía con numero, titulo e instruccion.
 */
export const traducirGuiaAlDominio = (payload) => Object.freeze((payload?.steps || payload?.pasos || []).map((paso, indice) => (
  crearPasoGuiaAccesible({
    numero: paso.step ?? paso.numero ?? indice + 1,
    titulo: paso.title ?? paso.titulo,
    instruccion: paso.instruction ?? paso.instruccion,
  })
)));

/**
 * Prepara los nombres carrier_id/caregiver_id/message requeridos por POST /quick-alert.
 * @param {{portadoraId: string, cuidadoraId?: string|null, mensaje: string}} aviso - Aviso español.
 * @returns {object} DTO externo de aviso rápido.
 */
export const traducirAvisoAlTransporte = ({ portadoraId, cuidadoraId, mensaje }) => ({
  carrier_id: portadoraId,
  ...(cuidadoraId ? { caregiver_id: cuidadoraId } : {}),
  message: mensaje,
});

/**
 * Convierte la respuesta de registro del aviso a nombres del Lenguaje Ubicuo.
 * @param {object} payload - Respuesta externa del endpoint de aviso rápido.
 * @returns {Readonly<object>} Confirmación con registrado y mensaje en español.
 */
export const traducirAvisoAlDominio = (payload) => Object.freeze({
  registrado: Boolean(payload?.registered ?? payload?.registrado),
  mensaje: payload?.message || payload?.mensaje || '',
  portadoraId: payload?.carrier_id || payload?.portadoraId || null,
  cuidadoraId: payload?.caregiver_id || payload?.cuidadoraId || null,
});
