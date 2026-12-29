/**
 * Biblioteca extensible de frases y sinónimos naturales en español para Okey KAYRA.
 * Capa de dominio pura: sin dependencias de React, Expo, red ni almacenamiento.
 */

import { COMANDOS_POR_ROL, normalizarRolAsistente } from './valueObjects.js';

/**
 * Normaliza texto libre de voz o teclado: pasa a minúsculas, elimina tildes/diacríticos,
 * signos de puntuación y espacios repetidos para facilitar coincidencias naturales.
 * @param {unknown} frase - Texto capturado por voz o escrito.
 * @returns {string} Frase normalizada lista para comparar.
 */
export const normalizarFraseVoz = (frase) =>
  String(frase ?? '')
    .trim()
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¡!¿?.,;:«»"'()[\]-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Diccionario central de sinónimos por intención.
 * Para añadir nuevas expresiones naturales basta con agregarlas a la lista de `frases`
 * o `palabrasClave` de la intención correspondiente.
 *
 * Nota: `AVISAR_CONTACTO` se resuelve automáticamente según el rol activo:
 * - Portadora -> `AVISAR_CIRCULO`
 * - Cuidadora -> `SOLICITAR_LLAMADA`
 */
export const BIBLIOTECA_SINONIMOS_VOZ = Object.freeze({
  ENVIAR_BESO: Object.freeze({
    frases: Object.freeze([
      'enviar beso',
      'envia un beso',
      'enviar un beso',
      'mandale un beso',
      'manda un beso',
      'mandar beso',
      'mandar un beso',
      'mandale un besito',
      'manda un besito',
      'un beso para mama',
      'un beso a mama',
      'un beso para camila',
      'un beso a camila',
      'darle un beso',
      'dale un beso',
      'quiero darle un beso',
      'quiero mandar un beso',
      'quiero enviar un beso',
      'te mando un beso',
      'besar a mama',
      'besar a camila',
      'beso para mama',
      'beso para camila',
    ]),
    palabrasClave: Object.freeze([
      'beso',
      'besos',
      'besito',
      'besitos',
      'besar',
      'muack',
      'muac',
    ]),
  }),

  ENVIAR_ABRAZO: Object.freeze({
    frases: Object.freeze([
      'enviar abrazo',
      'envia un abrazo',
      'enviar un abrazo',
      'mandale un abrazo',
      'manda un abrazo',
      'mandar abrazo',
      'mandar un abrazo',
      'abrazo de oso',
      'un abrazo de oso',
      'mandale un abrazo de oso',
      'abrazar a mama',
      'abrazar a camila',
      'abraza a mama',
      'abraza a camila',
      'quiero darle un abrazo',
      'quiero mandar un abrazo',
      'quiero enviar un abrazo',
      'darle un abrazo',
      'dale un abrazo',
      'dame un abrazo',
      'te mando un abrazo',
      'un abrazo para mama',
      'un abrazo para camila',
      'abrazo fuerte',
      'abrazo calido',
    ]),
    palabrasClave: Object.freeze([
      'abrazo',
      'abrazos',
      'abrazar',
      'abraza',
      'abrazarla',
      'abracito',
      'abrazito',
    ]),
  }),

  AVISAR_CONTACTO: Object.freeze({
    frases: Object.freeze([
      'avisar a mama',
      'avisar a mama elena',
      'avisa a mama',
      'avisale a mama',
      'avisale',
      'llama a mama',
      'llamar a mama',
      'llamala',
      'necesito ayuda',
      'pide ayuda',
      'pideme ayuda',
      'necesito apoyo',
      'dile a mama',
      'dile a mama que llegue',
      'ya llegue',
      'avisar que llegue',
      'quiero hablar',
      'quiero hablar con mama',
      'necesito hablar',
      'necesito hablar con mama',
      'avisar a camila',
      'avisa a camila',
      'avisale a camila',
      'llama a camila',
      'llamar a camila',
      'dile a camila',
      'quiero hablar con camila',
      'solicitar llamada',
      'pedir llamada',
      'avisar circulo',
      'enviar aviso',
      'mandar aviso',
    ]),
    palabrasClave: Object.freeze([
      'avisar',
      'avisa',
      'avisale',
      'aviso',
      'llamar',
      'llama',
      'llamala',
      'llamada',
      'ayuda',
      'auxilio',
      'alerta',
      'emergencia',
    ]),
  }),

  VOLVER_A_CASA: Object.freeze({
    frases: Object.freeze([
      'volver a casa',
      'ir a casa',
      'regresar a casa',
      'regreso seguro',
      'acompaname a casa',
      'acompanamiento de ruta',
      'mi ruta segura',
      'ruta segura',
    ]),
    palabrasClave: Object.freeze(['casa', 'ruta']),
  }),

  NECESITO_CALMA: Object.freeze({
    frases: Object.freeze([
      'necesito calma',
      'quiero calma',
      'mi calma',
      'respiracion guiada',
      'quiero respirar',
      'estoy nerviosa',
      'tengo ansiedad',
      'calmarme',
    ]),
    palabrasClave: Object.freeze(['calma', 'respirar', 'respiracion', 'kawsay']),
  }),

  MODO_SILENCIOSO: Object.freeze({
    frases: Object.freeze([
      'modo silencioso',
      'activar modo silencioso',
      'modo camuflado',
      'modo discreto',
      'ocultar pantalla',
    ]),
    palabrasClave: Object.freeze(['silencioso', 'camuflado', 'silencio']),
  }),

  VER_UBICACION: Object.freeze({
    frases: Object.freeze([
      'ver ubicacion',
      'consultar ubicacion',
      'donde esta camila',
      'ubicacion de camila',
      'ubicacion en vivo',
      'ver mapa',
    ]),
    palabrasClave: Object.freeze(['ubicacion', 'mapa']),
  }),

  REVISAR_SOLICITUDES: Object.freeze({
    frases: Object.freeze([
      'revisar solicitudes',
      'ver solicitudes',
      'ver avisos',
      'solicitudes pendientes',
      'avisos pendientes',
    ]),
    palabrasClave: Object.freeze(['solicitudes', 'pendientes']),
  }),

  VOLVER: Object.freeze({
    frases: Object.freeze([
      'volver',
      'volver atras',
      'volver a hoy',
      'volver a en vivo',
      'regresar',
      'salir',
      'cerrar asistente',
      'cerrar',
    ]),
    palabrasClave: Object.freeze(['volver', 'regresar', 'atras', 'cerrar', 'salir']),
  }),
});

/** Orden de prioridad para evitar ambigüedades (p. ej. "volver a casa" antes que "volver"). */
const ORDEN_EVALUACION = Object.freeze([
  'ENVIAR_BESO',
  'ENVIAR_ABRAZO',
  'VOLVER_A_CASA',
  'AVISAR_CONTACTO',
  'NECESITO_CALMA',
  'MODO_SILENCIOSO',
  'VER_UBICACION',
  'REVISAR_SOLICITUDES',
  'VOLVER',
]);

const contieneTerminoExacto = (textoNormalizado, termino) => {
  const limpio = normalizarFraseVoz(termino);
  if (!limpio) return false;
  const patron = new RegExp(`(^|\\s)${limpio.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`);
  return patron.test(textoNormalizado);
};

const traducirClavePorRol = (claveDiccionario, rolNormalizado) => {
  if (claveDiccionario === 'AVISAR_CONTACTO') {
    return rolNormalizado === 'Cuidadora' ? 'SOLICITAR_LLAMADA' : 'AVISAR_CIRCULO';
  }
  return claveDiccionario;
};

const esIntencionPermitidaEnFlujo = (intencion, rolNormalizado) => {
  if (intencion === 'VOLVER') return true;
  return COMANDOS_POR_ROL[rolNormalizado]?.includes(intencion) || false;
};

/**
 * Resuelve una frase natural dicha por voz hacia una intención válida para el rol activo.
 * Evalúa primero frases completas en orden de especificidad y luego palabras clave.
 * @param {unknown} frase - Frase pronunciada por la persona usuaria.
 * @param {'Portadora'|'Cuidadora'} [rol='Portadora'] - Rol español activo.
 * @returns {{intencion: string, fraseNormalizada: string, coincidencia: string}|null} Intención reconocida o `null`.
 */
export const resolverIntencionPorVoz = (frase, rol = 'Portadora') => {
  const rolNormalizado = normalizarRolAsistente(rol);
  const fraseNormalizada = normalizarFraseVoz(frase);
  if (!fraseNormalizada) return null;

  // 1. Coincidencia por frases completas (mayor precisión semántica).
  for (const clave of ORDEN_EVALUACION) {
    const intencion = traducirClavePorRol(clave, rolNormalizado);
    if (!esIntencionPermitidaEnFlujo(intencion, rolNormalizado)) continue;
    const entrada = BIBLIOTECA_SINONIMOS_VOZ[clave];
    const fraseCoincidente = entrada.frases.find((candidata) =>
      contieneTerminoExacto(fraseNormalizada, candidata),
    );
    if (fraseCoincidente) {
      return Object.freeze({
        intencion,
        fraseNormalizada,
        coincidencia: fraseCoincidente,
      });
    }
  }

  // 2. Coincidencia por palabras clave individuales dentro de la oración.
  for (const clave of ORDEN_EVALUACION) {
    const intencion = traducirClavePorRol(clave, rolNormalizado);
    if (!esIntencionPermitidaEnFlujo(intencion, rolNormalizado)) continue;
    const entrada = BIBLIOTECA_SINONIMOS_VOZ[clave];
    const palabraCoincidente = entrada.palabrasClave.find((palabra) =>
      contieneTerminoExacto(fraseNormalizada, palabra),
    );
    if (palabraCoincidente) {
      return Object.freeze({
        intencion,
        fraseNormalizada,
        coincidencia: palabraCoincidente,
      });
    }
  }

  return null;
};
