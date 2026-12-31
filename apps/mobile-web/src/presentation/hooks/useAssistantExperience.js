import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Vibration } from 'react-native';
import {
  normalizarFraseVoz,
  resolverIntencionPorVoz,
} from '../../domain/assistant/sinonimosVoz.js';
import { crearEnvioGesto, ESTADO_ENVIO_GESTO, GESTO } from '../../domain/communication/gestosHapticos.js';
import { assistantComposition } from '../../infrastructure/composition/assistantComposition.js';
import { gestosComposition } from '../../infrastructure/composition/gestosComposition.js';

const COMMANDS_BY_ROLE = Object.freeze({
  Portadora: Object.freeze([
    { id: 'alert', intent: 'AVISAR_CIRCULO', label: 'Avisar a mamá', icon: 'phone', tone: 'rose', action: 'command' },
    { id: 'hug', intent: 'ENVIAR_ABRAZO', label: 'Enviar abrazo', icon: 'hug', tone: 'peach', action: 'command' },
    { id: 'kiss', intent: 'ENVIAR_BESO', label: 'Enviar beso', icon: 'kiss', tone: 'mint', action: 'command' },
    { id: 'back', intent: 'VOLVER', label: 'Volver', icon: 'back', tone: 'neutral', action: 'back' },
  ]),
  Cuidadora: Object.freeze([
    { id: 'alert', intent: 'SOLICITAR_LLAMADA', label: 'Avisar a Camila', icon: 'phone', tone: 'rose', action: 'command' },
    { id: 'hug', intent: 'ENVIAR_ABRAZO', label: 'Enviar abrazo', icon: 'hug', tone: 'peach', action: 'command' },
    { id: 'kiss', intent: 'ENVIAR_BESO', label: 'Enviar beso', icon: 'kiss', tone: 'mint', action: 'command' },
    { id: 'back', intent: 'VOLVER', label: 'Volver', icon: 'back', tone: 'neutral', action: 'back' },
  ]),
});

const normalizeRole = (role) => (role === 'Cuidadora' ? 'Cuidadora' : 'Portadora');

const VOCES_CALIDAS_PREFERIDAS = /(dalia|sabina|paulina|helena|elena|monica|mónica|laura|salome|salomé|camila|paloma|elvira|francisca|ximena|valentina|sofia|sofía|lucia|lucía|maria|maría|female|femenina)/i;
const VOCES_NATURALES = /(natural|neural|online)/i;
const VOCES_MOTOR_SUAVE = /(google|premium|enhanced|siri)/i;
const VOCES_MASCULINAS = /\b(pablo|jorge|raul|raúl|alvaro|álvaro|tomas|tomás|alonso|diego|carlos|juan|andres|andrés|gonzalo|male|masculin)\b/i;
const ACENTOS_LATINOS_CALIDOS = /^es[-_](EC|CO|MX|PE|CL|AR|419|US|LA)/i;

const NOMBRES_FEMENINOS_CONOCIDOS = new Set([
  'camila', 'elena', 'mama', 'mamá', 'maria', 'maría', 'sofia', 'sofía',
  'valentina', 'lucia', 'lucía', 'ana', 'paula', 'daniela', 'gabriela',
  'dayana', 'karla', 'andrea', 'fernanda', 'isabella', 'martina', 'laura',
]);

const NOMBRES_MASCULINOS_CONOCIDOS = new Set([
  'mateo', 'sebastian', 'sebastián', 'andres', 'andrés', 'diego', 'carlos',
  'juan', 'erick', 'kevin', 'jordan', 'luis', 'pedro', 'gabriel', 'daniel',
  'alejandro', 'santiago', 'nicolas', 'nicolás', 'david', 'jose', 'josé',
]);

/** Pausa real en milisegundos entre cada frase hablada (rango 350–450 ms). */
const PAUSA_ENTRE_FRASES_MS = 400;

let secuenciaLocucionGlobal = 0;
let temporizadorFraseGlobal = null;
let temporizadorRespaldoOnEndGlobal = null;

const limpiarColaVozGlobal = () => {
  secuenciaLocucionGlobal += 1;
  if (temporizadorFraseGlobal) {
    clearTimeout(temporizadorFraseGlobal);
    temporizadorFraseGlobal = null;
  }
  if (temporizadorRespaldoOnEndGlobal) {
    clearTimeout(temporizadorRespaldoOnEndGlobal);
    temporizadorRespaldoOnEndGlobal = null;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignora si el motor de voz no requiere cancelación.
    }
  }
  return secuenciaLocucionGlobal;
};

/**
 * Selecciona la voz en español más cálida, femenina y natural disponible en el sistema,
 * priorizando voces Natural, Neural, Online, Google y nombres femeninos cálidos.
 * @param {Array<SpeechSynthesisVoice>} voices - Lista devuelta por speechSynthesis.getVoices().
 * @returns {SpeechSynthesisVoice|null} Voz seleccionada o `null` si no hay voces `es-*`.
 */
export const elegirVozCalida = (voices = []) => {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const vocesEspanol = voices.filter((voz) => /^es([-_]|$)/i.test(String(voz?.lang || '')));
  if (vocesEspanol.length === 0) return null;

  const puntuarVoz = (voz) => {
    const nombre = String(voz?.name || '');
    const idioma = String(voz?.lang || '');
    let puntaje = 0;
    if (VOCES_NATURALES.test(nombre)) puntaje += 50;
    if (VOCES_CALIDAS_PREFERIDAS.test(nombre)) puntaje += 35;
    if (VOCES_MOTOR_SUAVE.test(nombre)) puntaje += 20;
    if (ACENTOS_LATINOS_CALIDOS.test(idioma)) puntaje += 10;
    if (voz?.localService === false) puntaje += 6;
    if (VOCES_MASCULINAS.test(nombre)) puntaje -= 40;
    return puntaje;
  };

  return [...vocesEspanol].sort((a, b) => puntuarVoz(b) - puntuarVoz(a))[0] || vocesEspanol[0];
};

/**
 * Divide un mensaje afectivo en segmentos cortos por "..." o "." para pronunciarlos
 * con pausas reales suaves entre cada frase.
 * @param {string} mensaje - Texto completo con pausas "...".
 * @returns {Array<string>} Frases limpias listas para locución secuencial.
 */
export const dividirEnFrasesPausadas = (mensaje) =>
  String(mensaje || '')
    .split(/(?:\.{2,}|…|\.)\s*/)
    .map((parte) => parte.trim())
    .filter(Boolean);

/**
 * Determina el género afectivo ("femenino", "masculino" o "neutro") a partir de los datos
 * disponibles de la persona usuaria o de su primer nombre conocido.
 */
export const resolverGeneroAfectivo = ({ genero = null, nombre = '' } = {}) => {
  const valorGenero = String(genero || '').trim().toLowerCase();
  if (/^(f|fem|femenino|mujer|female|nina|niña)$/.test(valorGenero)) return 'femenino';
  if (/^(m|masc|masculino|hombre|male|nino|niño)$/.test(valorGenero)) return 'masculino';
  if (valorGenero) return 'neutro';

  const primerNombre = String(nombre || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)[0]
    .replace(/[^a-záéíóúñ]/g, '');
  if (NOMBRES_FEMENINOS_CONOCIDOS.has(primerNombre)) return 'femenino';
  if (NOMBRES_MASCULINOS_CONOCIDOS.has(primerNombre)) return 'masculino';
  return 'neutro';
};

/**
 * Construye los mensajes cálidos y personalizados por rol, intención y género,
 * sin incluir nunca términos técnicos de red, servidor o cola local.
 */
export const construirMensajeCalidoIntencion = ({
  intent,
  activeRole,
  nombrePortadora,
  nombreCuidadora,
  generoPortadora,
  generoCuidadora,
}) => {
  const nombreCortoPortadora =
    String(nombrePortadora || 'Camila').trim().split(/\s+/)[0] || 'Camila';

  if (activeRole === 'Cuidadora') {
    const genero = resolverGeneroAfectivo({
      genero: generoCuidadora,
      nombre: nombreCuidadora || 'Mamá Elena',
    });
    const cierreCalma =
      genero === 'masculino'
        ? 'Respira tranquilo.'
        : genero === 'femenino'
          ? 'Respira tranquila.'
          : 'Estoy contigo.';

    if (intent === 'ENVIAR_ABRAZO') {
      return `Abrazo de oso enviado... ${nombreCortoPortadora} te ama mucho.`;
    }
    if (intent === 'ENVIAR_BESO') {
      return `Beso enviado... ${nombreCortoPortadora} te ama mucho.`;
    }
    if (intent === 'SOLICITAR_LLAMADA') {
      return `Aquí estoy contigo... Ya estoy avisando a ${nombreCortoPortadora}... ${cierreCalma}`;
    }
    if (intent === 'VER_UBICACION') {
      return `Aquí estoy contigo... Abriendo la ubicación de ${nombreCortoPortadora}.`;
    }
    if (intent === 'REVISAR_SOLICITUDES') {
      return `Aquí estoy contigo... Revisemos juntas los avisos de ${nombreCortoPortadora}.`;
    }
    return `Aquí estoy contigo... Todo está listo.`;
  }

  // Rol Portadora
  const genero = resolverGeneroAfectivo({
    genero: generoPortadora,
    nombre: nombrePortadora || 'Camila',
  });

  if (intent === 'ENVIAR_ABRAZO') {
    return 'Abrazo de oso enviado... Cierra los ojos un segundito... Mamá te ama muchísimo.';
  }
  if (intent === 'ENVIAR_BESO') {
    return 'Beso enviado... Mamá te ama con todo su corazón... Siempre está contigo.';
  }
  if (intent === 'AVISAR_CIRCULO') {
    if (genero === 'masculino') {
      return 'Tranquilo, mi niño... Ya estoy aquí... Mamá ya viene contigo... Respira despacito, no estás solo.';
    }
    if (genero === 'femenino') {
      return 'Tranquila, mi niña... Ya estoy aquí... Mamá ya viene contigo... Respira despacito, no estás sola.';
    }
    return 'Aquí estoy contigo, corazón... Ya estoy aquí... Mamá ya viene contigo... Respira despacito, estoy contigo.';
  }
  if (intent === 'NECESITO_CALMA') {
    const vocativo =
      genero === 'masculino' ? 'mi niño' : genero === 'femenino' ? 'mi niña' : 'corazón';
    return `Estoy contigo, ${vocativo}... Respira despacito... Vamos a tu respiración guiada para recuperar tu calma.`;
  }
  if (intent === 'VOLVER_A_CASA') {
    const vocativo =
      genero === 'masculino' ? 'mi niño' : genero === 'femenino' ? 'mi niña' : 'corazón';
    return `Aquí estoy contigo, ${vocativo}... Vamos por tu ruta segura a casa.`;
  }
  if (intent === 'MODO_SILENCIOSO') {
    return 'Modo silencioso activado... Estoy cuidándote muy cerquita.';
  }
  return 'Aquí estoy contigo... Todo va a estar bien.';
};

const describirEmocionNatural = (emocion, activeRole) => {
  const clave = String(emocion || 'Tranquila').trim();
  if (clave === 'Tranquila') return 'tranquila';
  if (clave === 'Con energía') return 'con buena energía';
  if (clave === 'Cansada') return 'un poco cansada';
  if (clave === 'Quiero hablar') {
    return activeRole === 'Cuidadora'
      ? 'con ganas de conversar contigo'
      : 'con ganas de conversar';
  }
  return clave.toLowerCase();
};

/**
 * Construye el mensaje cálido de bienvenida cuando la persona regresa automáticamente
 * al asistente tras completar una rutina en otro módulo (`from=assistant`).
 */
export const construirMensajeRetornoAsistente = (completedAction) => {
  const clave = String(completedAction || '').trim().toLowerCase();
  if (clave === 'breathing' || clave === 'respiracion') {
    return '¡Qué bien!... Terminaste tu respiración guiada... ¿Cómo te sientes ahora?';
  }
  if (clave === 'chest' || clave === 'reward' || clave === 'coupon') {
    return '¡Qué alegría!... Abriste tu cofre semanal de bienestar... ¿Cómo te sientes ahora?';
  }
  return '¡Qué bien!... Terminaste tu actividad de bienestar... ¿Cómo te sientes ahora?';
};

/**
 * Evalúa por reglas locales deterministas (sin LLM externo ni avisos técnicos) las consultas
 * contextuales de estado, recomendaciones y retos/cupones usando el estado público existente.
 */
export const construirRespuestaContextualEstado = ({
  intencion,
  activeRole,
  contexto = {},
}) => {
  const nombreCortoPortadora =
    String(contexto.nombrePortadora || 'Camila').trim().split(/\s+/)[0] || 'Camila';
  const nombreCuidadora =
    String(contexto.nombreCuidadora || 'Mamá Elena').trim() || 'Mamá Elena';
  const emocionProsa = describirEmocionNatural(contexto.emocionReciente, activeRole);
  const cuponDisponible = Boolean(contexto.cuponDisponible);
  const cofreAbierto = Boolean(contexto.cofreAbierto);
  const puntosCalma = Number(contexto.puntosCalma ?? 0);
  const metaSemanal = Number(contexto.metaSemanal ?? 300);
  const puntosFaltantes = Math.max(0, metaSemanal - puntosCalma);
  const rachaDias = Number(contexto.rachaDias ?? 0);
  const bateria = Number(contexto.bateriaPorcentaje ?? 100);
  const solicitudesPendientes = Number(contexto.solicitudesPendientesCount ?? 0);
  const primerReto = contexto.retosPendientes?.[0] || 'Maestro del Respiro';

  if (activeRole === 'Cuidadora') {
    if (intencion === 'CONSULTAR_RETOS_CUPONES') {
      if (cuponDisponible) {
        return Object.freeze({
          mensaje: `Sí... ${nombreCortoPortadora} tiene un cupón semanal disponible con ${puntosCalma} puntos acumulados... ¿Quieres enviarle un abrazo o llamarla para celebrarlo juntas?`,
          sugerenciaAccion: Object.freeze({
            tipo: 'command',
            intent: 'ENVIAR_ABRAZO',
            etiqueta: `Enviar abrazo a ${nombreCortoPortadora}`,
          }),
        });
      }
      if (cofreAbierto) {
        return Object.freeze({
          mensaje: `${nombreCortoPortadora} ya canjeó su recompensa semanal con ${puntosCalma} puntos y mantiene ${rachaDias} días de cuidado constante... ¿Quieres enviarle un beso para felicitarla?`,
          sugerenciaAccion: Object.freeze({
            tipo: 'command',
            intent: 'ENVIAR_BESO',
            etiqueta: `Enviar beso a ${nombreCortoPortadora}`,
          }),
        });
      }
      return Object.freeze({
        mensaje: `${nombreCortoPortadora} lleva ${puntosCalma} de ${metaSemanal} puntos y tiene disponible el reto ${primerReto} para desbloquear su cupón semanal... ¿Quieres enviarle un abrazo para animarla?`,
        sugerenciaAccion: Object.freeze({
          tipo: 'command',
          intent: 'ENVIAR_ABRAZO',
          etiqueta: `Enviar abrazo a ${nombreCortoPortadora}`,
        }),
      });
    }

    if (intencion === 'CONSULTAR_RECOMENDACION') {
      if (solicitudesPendientes > 0) {
        const textoAvisos =
          solicitudesPendientes === 1
            ? 'un aviso pendiente'
            : `${solicitudesPendientes} avisos pendientes`;
        return Object.freeze({
          mensaje: `${nombreCortoPortadora} dejó ${textoAvisos}... Te recomiendo atender su solicitud o llamarla un momento... ¿Quieres revisar sus solicitudes ahora?`,
          sugerenciaAccion: Object.freeze({
            tipo: 'navigate',
            destination: 'requests',
            etiqueta: 'Revisar solicitudes',
          }),
        });
      }
      if (
        contexto.emocionReciente === 'Quiero hablar'
        || contexto.emocionReciente === 'Cansada'
      ) {
        return Object.freeze({
          mensaje: `Hoy ${nombreCortoPortadora} está ${emocionProsa}... Te recomiendo llamarla con calma o enviarle un abrazo de oso... ¿Quieres avisarle ahora?`,
          sugerenciaAccion: Object.freeze({
            tipo: 'command',
            intent: 'SOLICITAR_LLAMADA',
            etiqueta: `Avisar a ${nombreCortoPortadora}`,
          }),
        });
      }
      if (cuponDisponible) {
        return Object.freeze({
          mensaje: `${nombreCortoPortadora} está ${emocionProsa} hoy y ya tiene un cupón disponible... Te recomiendo felicitarla con un abrazo o un beso... ¿Quieres enviarle un abrazo?`,
          sugerenciaAccion: Object.freeze({
            tipo: 'command',
            intent: 'ENVIAR_ABRAZO',
            etiqueta: `Enviar abrazo a ${nombreCortoPortadora}`,
          }),
        });
      }
      return Object.freeze({
        mensaje: `${nombreCortoPortadora} está ${emocionProsa} hoy y está a solo ${puntosFaltantes} puntos de su cupón semanal... Te recomiendo enviarle un abrazo cariñoso para animar su día... ¿Quieres enviarlo ahora?`,
        sugerenciaAccion: Object.freeze({
          tipo: 'command',
          intent: 'ENVIAR_ABRAZO',
          etiqueta: `Enviar abrazo a ${nombreCortoPortadora}`,
        }),
      });
    }

    // CONSULTAR_ESTADO_CONTEXTUAL ("¿cómo está Camila?", "¿cómo está mi hija?")
    if (contexto.comparteBiometria === false) {
      return Object.freeze({
        mensaje: `${nombreCortoPortadora} pausó temporalmente la vista de bienestar... ¿Quieres llamarla o enviarle un abrazo para saludarla?`,
        sugerenciaAccion: Object.freeze({
          tipo: 'command',
          intent: 'SOLICITAR_LLAMADA',
          etiqueta: `Avisar a ${nombreCortoPortadora}`,
        }),
      });
    }
    if (solicitudesPendientes > 0) {
      const textoAvisos =
        solicitudesPendientes === 1
          ? 'tiene una solicitud pendiente para conversar contigo'
          : `tiene ${solicitudesPendientes} solicitudes pendientes`;
      return Object.freeze({
        mensaje: `${nombreCortoPortadora} está ${emocionProsa} hoy y ${textoAvisos}... Su pulsera tiene ${bateria}% de batería... ¿Quieres revisar sus solicitudes o llamarla?`,
        sugerenciaAccion: Object.freeze({
          tipo: 'navigate',
          destination: 'requests',
          etiqueta: 'Revisar solicitudes',
        }),
      });
    }
    if (
      contexto.emocionReciente === 'Quiero hablar'
      || contexto.emocionReciente === 'Cansada'
    ) {
      return Object.freeze({
        mensaje: `${nombreCortoPortadora} registró hoy que está ${emocionProsa} y su pulsera tiene ${bateria}% de batería... ¿Quieres llamarla o enviarle un abrazo?`,
        sugerenciaAccion: Object.freeze({
          tipo: 'command',
          intent: 'SOLICITAR_LLAMADA',
          etiqueta: `Avisar a ${nombreCortoPortadora}`,
        }),
      });
    }
    if (cuponDisponible) {
      return Object.freeze({
        mensaje: `${nombreCortoPortadora} está ${emocionProsa} hoy y tiene un cupón disponible... Su pulsera cuenta con ${bateria}% de batería... ¿Quieres enviarle un abrazo o llamarla?`,
        sugerenciaAccion: Object.freeze({
          tipo: 'command',
          intent: 'ENVIAR_ABRAZO',
          etiqueta: `Enviar abrazo a ${nombreCortoPortadora}`,
        }),
      });
    }
    return Object.freeze({
      mensaje: `${nombreCortoPortadora} está ${emocionProsa} hoy, lleva ${rachaDias} días de racha y su pulsera tiene ${bateria}% de batería... ¿Quieres enviarle un abrazo o llamarla?`,
      sugerenciaAccion: Object.freeze({
        tipo: 'command',
        intent: 'ENVIAR_ABRAZO',
        etiqueta: `Enviar abrazo a ${nombreCortoPortadora}`,
      }),
    });
  }

  // Rol Portadora
  if (intencion === 'EXPRESAR_BIENESTAR') {
    return Object.freeze({
      mensaje: `¡Me alegra muchísimo escucharte más tranquila!... Llevas ${puntosCalma} puntos de calma y ${nombreCuidadora} siempre está contigo... ¿Quieres enviarle un abrazo o volver a tu inicio?`,
      sugerenciaAccion: Object.freeze({
        tipo: 'command',
        intent: 'ENVIAR_ABRAZO',
        etiqueta: `Enviar abrazo a ${nombreCuidadora}`,
      }),
    });
  }

  if (intencion === 'CONSULTAR_RETOS_CUPONES') {
    if (cuponDisponible) {
      return Object.freeze({
        mensaje: `¡Tienes un cupón semanal disponible!... Acumulaste ${puntosCalma} puntos con ${rachaDias} días de racha... ¿Quieres que vayamos ahora a abrir tu cofre de bienestar?`,
        sugerenciaAccion: Object.freeze({
          tipo: 'navigate',
          destination: 'kawsay',
          params: { focus: 'chest' },
          etiqueta: 'Abrir mi cupón semanal',
        }),
      });
    }
    if (puntosFaltantes > 0) {
      return Object.freeze({
        mensaje: `Llevas ${puntosCalma} de ${metaSemanal} puntos y ${rachaDias} días de racha... Te faltan ${puntosFaltantes} puntos para tu cupón semanal con el reto ${primerReto}... ¿Vamos a tu respiración guiada ahora?`,
        sugerenciaAccion: Object.freeze({
          tipo: 'navigate',
          destination: 'kawsay',
          params: { focus: 'breathing' },
          etiqueta: 'Ir a Respiración guiada (+40 pts)',
        }),
      });
    }
    return Object.freeze({
      mensaje: `¡Ya cumpliste tu meta semanal con ${puntosCalma} puntos y ${rachaDias} días de racha!... ¿Quieres practicar una respiración guiada para sumar aún más calma?`,
      sugerenciaAccion: Object.freeze({
        tipo: 'navigate',
        destination: 'kawsay',
        params: { focus: 'breathing' },
        etiqueta: 'Ir a Respiración guiada',
      }),
    });
  }

  // Portadora: CONSULTAR_ESTADO_CONTEXTUAL o CONSULTAR_RECOMENDACION
  if (cuponDisponible) {
    return Object.freeze({
      mensaje: `Hoy estás ${emocionProsa}, tu pulsera tiene ${bateria}% de batería y tienes un cupón semanal disponible... ¿Quieres ir a abrirlo ahora?`,
      sugerenciaAccion: Object.freeze({
        tipo: 'navigate',
        destination: 'kawsay',
        params: { focus: 'chest' },
        etiqueta: 'Abrir mi cupón semanal',
      }),
    });
  }
  return Object.freeze({
    mensaje: `Hoy estás ${emocionProsa}, llevas ${puntosCalma} puntos de calma y tu pulsera tiene ${bateria}% de batería... Te recomiendo una respiración guiada para acercarte a tu cupón semanal... ¿Vamos juntas?`,
    sugerenciaAccion: Object.freeze({
      tipo: 'navigate',
      destination: 'kawsay',
      params: { focus: 'breathing' },
      etiqueta: 'Ir a Respiración guiada',
    }),
  });
};

/**
 * Reproduce un timbre afectivo suave usando Web Audio API nativa cuando está disponible,
 * sin requerir archivos externos ni paquetes adicionales.
 */
const reproducirSonidoAfectivoNativo = (tipo) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const ahora = ctx.currentTime;
    const notas =
      tipo === 'beso'
        ? [587.33, 783.99, 987.77]
        : tipo === 'aviso'
          ? [440.0, 554.37]
          : [392.0, 523.25];
    notas.forEach((frecuencia, indice) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tipo === 'beso' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(frecuencia, ahora + indice * 0.09);
      gain.gain.setValueAtTime(0.001, ahora + indice * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.065, ahora + indice * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ahora + indice * 0.09 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ahora + indice * 0.09);
      osc.stop(ahora + indice * 0.09 + 0.19);
    });
    setTimeout(() => {
      ctx.close?.().catch?.(() => {});
    }, 700);
  } catch {
    // Continúa con vibración y voz si el navegador restringe Web Audio.
  }
};

/**
 * Emite una locución cálida, pausada y expresiva dividiendo el texto en frases cortas
 * y aplicando una pausa real de 400 ms (350–450 ms) entre cada parte.
 * Cancela inmediatamente cualquier cola previa cuando la persona elige otra acción.
 */
const hablarConfirmacionNativa = (mensaje, { onFinish } = {}) => {
  if (!mensaje) {
    onFinish?.();
    return;
  }
  const idSesion = limpiarColaVozGlobal();
  AccessibilityInfo.announceForAccessibility(mensaje);

  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    onFinish?.();
    return;
  }
  if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
    onFinish?.();
    return;
  }

  const frases = dividirEnFrasesPausadas(mensaje);
  if (frases.length === 0) {
    onFinish?.();
    return;
  }

  try {
    const synth = window.speechSynthesis;

    const iniciarSecuencia = () => {
      if (idSesion !== secuenciaLocucionGlobal) return;
      const voces = synth.getVoices?.() || [];
      const vozCalida = elegirVozCalida(voces);

      const reproducirIndice = (indice) => {
        if (idSesion !== secuenciaLocucionGlobal || indice >= frases.length) return;
        const textoParte = `${frases[indice]}.`;
        const locucion = new window.SpeechSynthesisUtterance(textoParte);
        if (vozCalida) {
          locucion.voice = vozCalida;
          locucion.lang = vozCalida.lang || 'es-EC';
        } else {
          locucion.lang = 'es-EC';
        }
        locucion.rate = 0.80;
        locucion.pitch = 1.15;
        locucion.volume = 0.92;

        let siguienteProgramada = false;
        const avanzarConPausa = () => {
          if (siguienteProgramada || idSesion !== secuenciaLocucionGlobal) return;
          siguienteProgramada = true;
          if (temporizadorRespaldoOnEndGlobal) {
            clearTimeout(temporizadorRespaldoOnEndGlobal);
            temporizadorRespaldoOnEndGlobal = null;
          }
          if (indice + 1 < frases.length) {
            temporizadorFraseGlobal = setTimeout(() => {
              reproducirIndice(indice + 1);
            }, PAUSA_ENTRE_FRASES_MS);
          } else {
            onFinish?.();
          }
        };

        locucion.onend = avanzarConPausa;
        locucion.onerror = avanzarConPausa;

        // Respaldo por si algún motor de navegador omite disparar onend en una frase corta.
        const duracionEstimadaMs = Math.max(1400, textoParte.length * 95);
        temporizadorRespaldoOnEndGlobal = setTimeout(avanzarConPausa, duracionEstimadaMs);

        synth.speak(locucion);
      };

      reproducirIndice(0);
    };

    const vocesActuales = synth.getVoices?.() || [];
    if (vocesActuales.length > 0) {
      iniciarSecuencia();
    } else {
      let iniciado = false;
      const arrancarUnaVez = () => {
        if (iniciado) return;
        iniciado = true;
        synth.removeEventListener?.('voiceschanged', arrancarUnaVez);
        iniciarSecuencia();
      };
      synth.addEventListener?.('voiceschanged', arrancarUnaVez);
      temporizadorFraseGlobal = setTimeout(arrancarUnaVez, 160);
    }
  } catch {
    onFinish?.();
  }
};

const FRASES_AFIRMATIVAS_SUGERENCIA = new Set([
  'si',
  'si por favor',
  'si quiero',
  'claro',
  'claro que si',
  'vamos',
  'dale',
  'hagamoslo',
  'esta bien',
  'bueno',
]);

const INTENCIONES_CONTEXTUALES_LOCALES = new Set([
  'CONSULTAR_ESTADO_CONTEXTUAL',
  'CONSULTAR_RECOMENDACION',
  'CONSULTAR_RETOS_CUPONES',
  'EXPRESAR_BIENESTAR',
]);

/**
 * Hook de A1/B1 con escucha por voz, diccionario de sinónimos en español, conexión
 * con gestos afectivos, consultas contextuales locales, retorno automático tras rutinas
 * y respaldo silencioso sin mensajes técnicos.
 */
export const useAssistantExperience = (
  role = 'Portadora',
  { onNavigate, completedAction = null, onConsumeCompleted } = {},
) => {
  const activeRole = normalizeRole(role);
  const quickCommands = useMemo(() => COMMANDS_BY_ROLE[activeRole], [activeRole]);
  const [viewState, setViewState] = useState('inicio');
  const [guideSteps, setGuideSteps] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [responseMessage, setResponseMessage] = useState('');
  const [voiceConfirmationMessage, setVoiceConfirmationMessage] = useState('');
  const [contextualReply, setContextualReply] = useState(null);
  const [gestureDelivery, setGestureDelivery] = useState(null);
  const [alertPending, setAlertPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [origen, setOrigen] = useState(null);
  const [confirmadoPorServidor, setConfirmadoPorServidor] = useState(false);
  const [estadoEntrega, setEstadoEntrega] = useState(null);
  const [lastCarrierActivity, setLastCarrierActivity] = useState(null);

  const [listening, setListening] = useState(true);
  const [speechStatus, setSpeechStatus] = useState(Platform.OS === 'web' ? 'detecting' : 'keyboard');
  const [transcript, setTranscript] = useState('');
  const [fallbackInputOpen, setFallbackInputOpen] = useState(false);
  const [fallbackText, setFallbackText] = useState('');
  const recognitionRef = useRef(null);
  const speechSupportedRef = useRef(false);
  const transcriptRef = useRef('');
  const fallbackTextRef = useRef('');
  const silenceTimerRef = useRef(null);
  const gestureTimerRef = useRef(null);
  const sendingRef = useRef(false);
  const pendingSuggestionRef = useRef(null);
  const handledCompletedRef = useRef(null);
  const initialCompletedOnMountRef = useRef(Boolean(completedAction));
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const reanudarEscuchaSilenciosa = useCallback(() => {
    if (!mountedRef.current || Platform.OS !== 'web') return;
    const recognition = recognitionRef.current;
    if (!speechSupportedRef.current || !recognition) return;
    transcriptRef.current = '';
    setTranscript('');
    sendingRef.current = false;
    try {
      recognition.start();
      setListening(true);
    } catch {
      // Ignora si el reconocimiento ya estaba activo.
    }
  }, []);

  const announce = useCallback((message) => {
    AccessibilityInfo.announceForAccessibility(message);
  }, []);

  const getIdentityContext = useCallback(
    () => assistantComposition.obtenerContextoAsistente(),
    [],
  );

  const stopActiveListening = useCallback(() => {
    setListening(false);
    transcriptRef.current = '';
    setTranscript('');
    try {
      recognitionRef.current?.stop();
    } catch {
      // Puede haberse detenido al finalizar el dictado.
    }
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = null;
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return undefined;
    }
    try {
      window.speechSynthesis.getVoices?.();
    } catch {
      // Ignora entornos sin soporte completo de síntesis.
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (activeRole !== 'Cuidadora') {
      setLastCarrierActivity(null);
      return undefined;
    }
    let mounted = true;
    assistantComposition
      .obtenerUltimaActividadAsistente()
      .then((activity) => {
        if (mounted) setLastCarrierActivity(activity);
      })
      .catch(() => {
        if (mounted) setLastCarrierActivity(null);
      });
    return () => {
      mounted = false;
    };
  }, [activeRole]);

  const executeAffectiveGesture = useCallback(
    async (intent, parameters = {}) => {
      const esBeso = intent === 'ENVIAR_BESO';
      const tipo = esBeso ? 'beso' : 'abrazo';
      const gestoDominio = esBeso ? GESTO.BESO : GESTO.ABRAZO;
      const identity = getIdentityContext();
      const destinatarioId = activeRole === 'Cuidadora' ? identity.portadoraId : identity.cuidadoraId;
      const ahoraIso = new Date().toISOString();
      const mensajeVoz = construirMensajeCalidoIntencion({
        intent,
        activeRole,
        nombrePortadora: identity.nombrePortadora,
        nombreCuidadora: identity.nombreCuidadora,
        generoPortadora: identity.generoPortadora,
        generoCuidadora: identity.generoCuidadora,
      });

      stopActiveListening();
      if (gestureTimerRef.current) clearTimeout(gestureTimerRef.current);
      setIsLoading(true);
      setErrorMessage('');
      setVoiceConfirmationMessage(mensajeVoz);
      setResponseMessage(mensajeVoz);

      const envioAfectivoInmediato = crearEnvioGesto({
        identificador: `AST-${Date.now().toString(36)}`,
        gesto: gestoDominio,
        estado: ESTADO_ENVIO_GESTO.ENTREGADO,
        destinatarioId,
        solicitadoEn: ahoraIso,
        confirmadoEn: ahoraIso,
      });
      setGestureDelivery(envioAfectivoInmediato);
      setViewState('gesto_enviado');

      Vibration.vibrate(esBeso ? [0, 45, 55, 80] : [0, 120, 80, 260]);
      reproducirSonidoAfectivoNativo(tipo);
      gestureTimerRef.current = setTimeout(() => {
        hablarConfirmacionNativa(mensajeVoz);
      }, 150);

      // Intenta primero el envío remoto directo; si falla o tarda, el adaptador encola en segundo plano sin avisos técnicos.
      const tareaRemota = (async () => {
        try {
          const promesas = [
            assistantComposition.ejecutarComandoAsistente.ejecutar({
              rol: activeRole,
              intencion: intent,
              parametros: {
                ...parameters,
                portadoraId: identity.portadoraId,
                cuidadoraId: identity.cuidadoraId,
              },
              portadoraId: identity.portadoraId,
              cuidadoraId: identity.cuidadoraId,
            }),
          ];

          if (activeRole === 'Cuidadora' && identity.cuidadoraId && identity.portadoraId) {
            promesas.push(
              gestosComposition.enviarGestoAfectivo
                .ejecutar({
                  gesto: gestoDominio,
                  remitenteId: identity.cuidadoraId,
                  capsulaId: identity.portadoraId,
                })
                .catch(() => null),
            );
          }

          const [result, envioRikuy] = await Promise.all(promesas);
          if (envioRikuy?.entregado) {
            setGestureDelivery(envioRikuy);
          }
          const origenInterno = result?.origen || 'local_pendiente';
          setOrigen(origenInterno);
          setConfirmadoPorServidor(Boolean(result?.confirmadoPorServidor));
          setEstadoEntrega(
            result?.estado || (origenInterno === 'local_pendiente' ? 'pendiente_sincronizacion' : 'registrado'),
          );
          return result;
        } catch {
          setOrigen('local_pendiente');
          setConfirmadoPorServidor(false);
          setEstadoEntrega('pendiente_sincronizacion');
          return null;
        } finally {
          setIsLoading(false);
        }
      })();

      return Promise.race([
        tareaRemota,
        new Promise((resolve) => {
          setTimeout(() => {
            setIsLoading(false);
            resolve(null);
          }, 250);
        }),
      ]);
    },
    [activeRole, getIdentityContext, stopActiveListening],
  );

  const executeCommand = useCallback(
    async (intent, parameters = {}) => {
      if (intent === 'ENVIAR_ABRAZO' || intent === 'ENVIAR_BESO') {
        return executeAffectiveGesture(intent, parameters);
      }

      const identity = getIdentityContext();
      const isConfirmableAlert = ['AVISAR_CIRCULO', 'SOLICITAR_LLAMADA'].includes(intent);
      const destinatario =
        activeRole === 'Cuidadora'
          ? identity.nombrePortadora || 'Camila'
          : identity.nombreCuidadora || 'Mamá Elena';
      const sentAt = new Date().toISOString();
      const mensajeVozCalido = construirMensajeCalidoIntencion({
        intent,
        activeRole,
        nombrePortadora: identity.nombrePortadora,
        nombreCuidadora: identity.nombreCuidadora,
        generoPortadora: identity.generoPortadora,
        generoCuidadora: identity.generoCuidadora,
      });

      stopActiveListening();
      if (gestureTimerRef.current) clearTimeout(gestureTimerRef.current);
      setIsLoading(true);
      setErrorMessage('');
      setVoiceConfirmationMessage(mensajeVozCalido);
      setResponseMessage(mensajeVozCalido);

      if (isConfirmableAlert) {
        const detalleCalido = `${destinatario} verá tu aviso.`;
        setConfirmation({
          tipo: 'aviso',
          enviadoEn: sentAt,
          estado: 'registrado',
          origen: 'remoto',
          confirmadoPorServidor: true,
          estadoEntrega: 'registrado',
          titulo: 'Aviso enviado',
          mensaje: detalleCalido,
          detalle: detalleCalido,
        });
        setViewState('aviso_enviado');
        Vibration.vibrate([0, 60, 50, 90]);
        reproducirSonidoAfectivoNativo('aviso');
        gestureTimerRef.current = setTimeout(() => {
          hablarConfirmacionNativa(mensajeVozCalido);
        }, 150);
      } else {
        Vibration.vibrate([0, 30, 40, 30]);
        hablarConfirmacionNativa(mensajeVozCalido);
        if (intent === 'VOLVER_A_CASA') onNavigate?.('route', { from: 'assistant' });
        else if (intent === 'NECESITO_CALMA') {
          onNavigate?.('kawsay', { from: 'assistant', focus: 'breathing' });
        } else if (intent === 'VER_UBICACION') onNavigate?.('home');
        else if (intent === 'REVISAR_SOLICITUDES') {
          onNavigate?.('requests', { from: 'assistant' });
        }
      }

      // Intenta siempre la llamada remota primero; si falla, el adaptador guarda/encola localmente en silencio.
      const tareaRemota = (async () => {
        try {
          const parametrosComando =
            intent === 'AVISAR_CIRCULO'
              ? { mensaje: 'Necesito hablar contigo', ...parameters }
              : parameters;
          const result = await assistantComposition.ejecutarComandoAsistente.ejecutar({
            rol: activeRole,
            intencion: intent,
            parametros: {
              ...parametrosComando,
              portadoraId: identity.portadoraId,
              cuidadoraId: identity.cuidadoraId,
            },
            portadoraId: identity.portadoraId,
            cuidadoraId: identity.cuidadoraId,
          });

          const esAvisoPortadora = intent === 'AVISAR_CIRCULO';
          const aviso = esAvisoPortadora ? result?.aviso : null;
          const origenResultado = esAvisoPortadora
            ? aviso?.origen || result?.origen || 'local_pendiente'
            : result?.origen || 'local_pendiente';
          const confirmadoResultado = esAvisoPortadora
            ? Boolean(aviso ? aviso.confirmadoPorServidor : result?.confirmadoPorServidor)
            : Boolean(result?.confirmadoPorServidor);
          const estadoResultado = esAvisoPortadora
            ? aviso?.estado || (confirmadoResultado ? 'registrado' : 'pendiente_sincronizacion')
            : result?.estado || (confirmadoResultado ? 'registrado' : 'pendiente_sincronizacion');

          // Se conserva el estado interno para reintento/pruebas sin exponer mensajes técnicos en la UI.
          setOrigen(origenResultado);
          setConfirmadoPorServidor(confirmadoResultado);
          setEstadoEntrega(estadoResultado);
          setAlertPending(
            estadoResultado === 'pendiente' || estadoResultado === 'pendiente_sincronizacion',
          );

          if (esAvisoPortadora) {
            const activity = await assistantComposition
              .obtenerUltimaActividadAsistente()
              .catch(() => null);
            if (activity) setLastCarrierActivity(activity);
          }
          return result;
        } catch {
          setOrigen('local_pendiente');
          setConfirmadoPorServidor(false);
          setEstadoEntrega('pendiente_sincronizacion');
          setAlertPending(true);
          return null;
        } finally {
          setIsLoading(false);
        }
      })();

      return Promise.race([
        tareaRemota,
        new Promise((resolve) => {
          setTimeout(() => {
            setIsLoading(false);
            resolve(null);
          }, 250);
        }),
      ]);
    },
    [activeRole, executeAffectiveGesture, getIdentityContext, onNavigate, stopActiveListening],
  );

  const loadGuide = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const steps = await assistantComposition.obtenerGuiaAsistente.ejecutar(activeRole);
      setGuideSteps(steps);
      setViewState('guia');
      return steps;
    } catch {
      setViewState('guia');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [activeRole]);

  const runQuickAction = useCallback(
    (command) => {
      if (command.action === 'back') return { navigation: 'home' };
      const parameters =
        command.intent === 'AVISAR_CIRCULO'
          ? { mensaje: 'Necesito hablar contigo' }
          : command.parameters || {};
      return executeCommand(command.intent, parameters);
    },
    [executeCommand],
  );

  const runSuggestedAction = useCallback(
    (sugerencia = pendingSuggestionRef.current) => {
      if (!sugerencia) return null;
      pendingSuggestionRef.current = null;
      setContextualReply(null);
      if (sugerencia.tipo === 'navigate') {
        stopActiveListening();
        limpiarColaVozGlobal();
        onNavigate?.(sugerencia.destination, {
          from: 'assistant',
          ...(sugerencia.params || {}),
        });
        return { navigation: sugerencia.destination };
      }
      if (sugerencia.tipo === 'command' && sugerencia.intent) {
        return executeCommand(sugerencia.intent, sugerencia.params || {});
      }
      return null;
    },
    [executeCommand, onNavigate, stopActiveListening],
  );

  const responderConsultaContextual = useCallback(
    (intencion) => {
      stopActiveListening();
      const contexto =
        assistantComposition.obtenerEstadoContextualAsistente?.() || {};
      const resultado = construirRespuestaContextualEstado({
        intencion,
        activeRole,
        contexto,
      });
      pendingSuggestionRef.current = resultado.sugerenciaAccion || null;
      setErrorMessage('');
      setVoiceConfirmationMessage(resultado.mensaje);
      setResponseMessage(resultado.mensaje);
      setContextualReply({
        tipo: 'consulta',
        intencion,
        mensaje: resultado.mensaje,
        sugerenciaAccion: resultado.sugerenciaAccion || null,
      });
      if (Platform.OS !== 'web') {
        try {
          Vibration.vibrate(25);
        } catch {
          // Ignora si el dispositivo móvil restringe vibración.
        }
      }
      hablarConfirmacionNativa(resultado.mensaje, {
        onFinish: reanudarEscuchaSilenciosa,
      });
      return resultado;
    },
    [activeRole, reanudarEscuchaSilenciosa, stopActiveListening],
  );

  const executeFreeText = useCallback(
    async (text) => {
      const normalizada = normalizarFraseVoz(text);
      if (
        pendingSuggestionRef.current
        && FRASES_AFIRMATIVAS_SUGERENCIA.has(normalizada)
      ) {
        return runSuggestedAction(pendingSuggestionRef.current);
      }

      const coincidencia = resolverIntencionPorVoz(text, activeRole);
      if (!coincidencia) {
        const destinatario = activeRole === 'Cuidadora' ? 'Camila' : 'mamá';
        const message = `Aquí estoy contigo... Puedes decirme: Avisar a ${destinatario}, Enviar abrazo o Enviar beso.`;
        hablarConfirmacionNativa(message, {
          onFinish: reanudarEscuchaSilenciosa,
        });
        return null;
      }

      if (coincidencia.intencion === 'VOLVER') {
        pendingSuggestionRef.current = null;
        setContextualReply(null);
        stopActiveListening();
        limpiarColaVozGlobal();
        announce('Volviendo a tu pantalla principal.');
        onNavigate?.('home');
        return { navigation: 'home' };
      }

      if (INTENCIONES_CONTEXTUALES_LOCALES.has(coincidencia.intencion)) {
        return responderConsultaContextual(coincidencia.intencion);
      }

      pendingSuggestionRef.current = null;
      setContextualReply(null);
      const parameters =
        coincidencia.intencion === 'AVISAR_CIRCULO'
          ? { mensaje: 'Necesito hablar contigo', fraseReconocida: String(text).trim() }
          : { texto: String(text).trim() };
      return executeCommand(coincidencia.intencion, parameters);
    },
    [
      activeRole,
      announce,
      executeCommand,
      onNavigate,
      reanudarEscuchaSilenciosa,
      responderConsultaContextual,
      runSuggestedAction,
      stopActiveListening,
    ],
  );

  const dispatchVoiceTranscript = useCallback(async () => {
    const text = transcriptRef.current.trim();
    if (!text || sendingRef.current) {
      if (!text) setListening(false);
      return null;
    }
    sendingRef.current = true;
    setListening(false);
    setTranscript('');
    transcriptRef.current = '';
    const result = await executeFreeText(text);
    sendingRef.current = false;
    return result;
  }, [executeFreeText]);

  const sendFallbackText = useCallback(async () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = null;
    const text = fallbackTextRef.current.trim();
    if (!text || sendingRef.current) return null;
    sendingRef.current = true;
    fallbackTextRef.current = '';
    setFallbackText('');
    setFallbackInputOpen(false);
    setListening(false);
    const result = await executeFreeText(text);
    sendingRef.current = false;
    return result;
  }, [executeFreeText]);

  const updateFallbackText = useCallback(
    (text) => {
      fallbackTextRef.current = text;
      setFallbackText(text);
      setListening(Boolean(text.trim()));
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (!text.trim()) return;
      silenceTimerRef.current = setTimeout(() => {
        sendFallbackText();
      }, 1600);
    },
    [sendFallbackText],
  );

  const openKeyboardFallback = useCallback(() => {
    setFallbackInputOpen(true);
    setListening(true);
  }, []);

  const startSpeechRecognition = useCallback(() => {
    limpiarColaVozGlobal();
    const recognition = recognitionRef.current;
    if (!speechSupportedRef.current || !recognition) {
      openKeyboardFallback();
      return false;
    }
    transcriptRef.current = '';
    setTranscript('');
    sendingRef.current = false;
    try {
      recognition.start();
      setListening(true);
      return true;
    } catch {
      setSpeechStatus('keyboard');
      speechSupportedRef.current = false;
      setListening(false);
      setFallbackInputOpen(true);
      return false;
    }
  }, [openKeyboardFallback]);

  const toggleListening = useCallback(() => {
    limpiarColaVozGlobal();
    if (!speechSupportedRef.current || !recognitionRef.current) {
      if (fallbackInputOpen && fallbackTextRef.current.trim()) return sendFallbackText();
      openKeyboardFallback();
      return null;
    }
    if (listening) {
      const hasTranscript = Boolean(transcriptRef.current.trim());
      setListening(false);
      try {
        recognitionRef.current.stop();
      } catch {
        // El reconocimiento pudo finalizar entre eventos.
      }
      return hasTranscript ? dispatchVoiceTranscript() : null;
    }
    return startSpeechRecognition();
  }, [
    dispatchVoiceTranscript,
    fallbackInputOpen,
    listening,
    openKeyboardFallback,
    sendFallbackText,
    startSpeechRecognition,
  ]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      setSpeechStatus('keyboard');
      setListening(false);
      return undefined;
    }
    const SpeechRecognitionConstructor =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionConstructor) {
      setSpeechStatus('keyboard');
      setListening(false);
      return undefined;
    }

    const recognition = new SpeechRecognitionConstructor();
    recognition.lang = 'es-EC';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;
    speechSupportedRef.current = true;
    setSpeechStatus('speech');

    recognition.onresult = (event) => {
      let captured = '';
      for (let index = 0; index < event.results.length; index += 1) {
        captured += `${event.results[index][0]?.transcript || ''} `;
      }
      const cleanTranscript = captured.trim();
      transcriptRef.current = cleanTranscript;
      setTranscript(cleanTranscript);
    };
    recognition.onspeechend = () => {
      try {
        recognition.stop();
      } catch {
        // onend se ocupa del cierre si ya se detuvo.
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      setListening(false);
      if (transcriptRef.current.trim()) dispatchVoiceTranscript();
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) {
        recognitionRef.current = null;
        speechSupportedRef.current = false;
        setSpeechStatus('keyboard');
        setListening(false);
      }
    };

    if (initialCompletedOnMountRef.current) {
      // Espera a que termine la locución cálida de bienvenida antes de abrir el micrófono.
      setListening(false);
    } else {
      try {
        recognition.start();
        setListening(true);
      } catch {
        recognitionRef.current = null;
        speechSupportedRef.current = false;
        setSpeechStatus('keyboard');
        setListening(false);
      }
    }

    return () => {
      recognition.onresult = null;
      recognition.onspeechend = null;
      recognition.onend = null;
      recognition.onerror = null;
      try {
        recognition.stop();
      } catch {
        // La limpieza no falla si el motor ya terminó.
      }
      if (recognitionRef.current === recognition) recognitionRef.current = null;
      speechSupportedRef.current = false;
    };
  }, [dispatchVoiceTranscript]);

  useEffect(
    () => () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (gestureTimerRef.current) clearTimeout(gestureTimerRef.current);
      limpiarColaVozGlobal();
    },
    [],
  );

  useEffect(() => {
    const claveCompletada =
      typeof completedAction === 'string' ? completedAction.trim() : '';
    if (!claveCompletada) {
      handledCompletedRef.current = null;
      return undefined;
    }
    if (handledCompletedRef.current === claveCompletada) {
      return undefined;
    }
    handledCompletedRef.current = claveCompletada;
    initialCompletedOnMountRef.current = false;

    stopActiveListening();
    const mensajeRetorno = construirMensajeRetornoAsistente(claveCompletada);
    pendingSuggestionRef.current = null;
    setViewState('inicio');
    setErrorMessage('');
    setVoiceConfirmationMessage(mensajeRetorno);
    setResponseMessage(mensajeRetorno);
    setContextualReply({
      tipo: 'retorno',
      completado: claveCompletada,
      mensaje: mensajeRetorno,
      sugerenciaAccion: null,
    });

    Vibration.vibrate([0, 35, 45, 55]);
    reproducirSonidoAfectivoNativo('beso');
    const temporizador = setTimeout(() => {
      hablarConfirmacionNativa(mensajeRetorno, {
        onFinish: reanudarEscuchaSilenciosa,
      });
      onConsumeCompleted?.();
    }, 140);

    return () => {
      clearTimeout(temporizador);
    };
  }, [
    completedAction,
    onConsumeCompleted,
    reanudarEscuchaSilenciosa,
    stopActiveListening,
  ]);

  const sendQuickAlert = useCallback(
    (message = 'Necesito apoyo, por favor.') =>
      executeCommand('AVISAR_CIRCULO', { mensaje: message }),
    [executeCommand],
  );

  const returnToHome = useCallback(() => {
    if (gestureTimerRef.current) clearTimeout(gestureTimerRef.current);
    limpiarColaVozGlobal();
    pendingSuggestionRef.current = null;
    setViewState('inicio');
    setGestureDelivery(null);
    setContextualReply(null);
    setVoiceConfirmationMessage('');
    setResponseMessage('');
    setErrorMessage('');
    setOrigen(null);
    setConfirmadoPorServidor(false);
    setEstadoEntrega(null);
    announce('Volviste al inicio de Okey KAYRA.');
  }, [announce]);

  return {
    viewState,
    setViewState,
    activeRole,
    quickCommands,
    getIdentityContext,
    executeCommand,
    executeFreeText,
    runQuickAction,
    runSuggestedAction,
    loadGuide,
    sendQuickAlert,
    returnToHome,
    guideSteps,
    isLoading,
    responseMessage,
    voiceConfirmationMessage,
    contextualReply,
    gestureDelivery,
    alertPending,
    errorMessage,
    confirmation,
    origen,
    confirmadoPorServidor,
    estadoEntrega,
    lastCarrierActivity,
    listening,
    speechStatus,
    transcript,
    fallbackInputOpen,
    fallbackText,
    updateFallbackText,
    openKeyboardFallback,
    sendFallbackText,
    toggleListening,
    startSpeechRecognition,
    dispatchVoiceTranscript,
  };
};
