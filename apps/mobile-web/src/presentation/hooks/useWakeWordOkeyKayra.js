import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

export const COOLDOWN_WAKE_WORD_MS = 2500;
const REINTENTO_ESCUCHA_MS = 320;
const REINTENTO_RED_MS = 1500;
const IDIOMA_PRINCIPAL = 'es-EC';
const IDIOMA_RESPALDO = 'es-ES';

let wakeWordPausadoPorGrabacion = false;
const listenersPausaWakeWord = new Set();

/**
 * Pausa o reanuda la escucha continua del wake word en Web mientras otra pantalla
 * (p. ej. UserHomeScreen con expo-audio) usa el micrófono, sin tocar useKayraStore.
 * @param {boolean} pausado
 */
export const pausarWakeWordPorGrabacion = (pausado) => {
  const siguiente = Boolean(pausado);
  if (wakeWordPausadoPorGrabacion === siguiente) return;
  wakeWordPausadoPorGrabacion = siguiente;
  listenersPausaWakeWord.forEach((listener) => listener(siguiente));
};

export const FRASES_WAKE_WORD_OKEY_KAYRA = Object.freeze([
  'okey kayra',
  'ok kayra',
  'okey kaira',
  'ok kaira',
  'hola kayra',
  'hola kaira',
]);

/**
 * Normaliza transcripciones de voz a minúsculas sin tildes ni signos de puntuación
 * para evaluar coincidencias exactas de la palabra de activación.
 * @param {unknown} texto - Texto transcrito por el motor de voz.
 * @returns {string} Texto limpio en minúsculas con espacios simples.
 */
export const normalizarTextoWakeWord = (texto) =>
  String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Detecta si un texto contiene alguna de las variantes admitidas de activación Okey KAYRA.
 * @param {unknown} texto - Transcripción parcial o final.
 * @returns {string|null} Frase detectada o `null` si no hay coincidencia.
 */
export const detectarWakeWordOkeyKayra = (texto) => {
  const normalizado = normalizarTextoWakeWord(texto);
  if (!normalizado) return null;
  const acolchado = ` ${normalizado} `;
  for (const frase of FRASES_WAKE_WORD_OKEY_KAYRA) {
    if (acolchado.includes(` ${frase} `)) {
      return frase;
    }
  }
  return null;
};

const obtenerConstructorSpeechWeb = () => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

/**
 * Hook multiplataforma de activación por voz "Okey KAYRA".
 * - En Web con Web Speech API: mantiene escucha continua en primer plano (`es-EC` con fallback `es-ES`).
 * - En Celular (Android / iOS en Expo Go) o navegadores sin soporte: expone modo `'manual'`
 *   sin errores ni avisos técnicos, dejando listo el contrato `onWakeWord` (y `nativeEngine`
 *   opcional para conectar `expo-speech-recognition` o `Porcupine` en el futuro).
 *
 * @param {Object|Function} [opciones]
 * @param {Function} [opciones.onWakeWord] - Callback disparado al detectar la frase de activación.
 * @param {boolean} [opciones.enabled=true] - Permite pausar la escucha cuando ya se está en `/assistant`.
 * @param {number} [opciones.cooldownMs=2500] - Ventana mínima en ms entre activaciones consecutivas.
 * @param {Object|null} [opciones.nativeEngine=null] - Adaptador nativo futuro opcional (Opción B).
 * @returns {{ isListening: boolean, isSupported: boolean, mode: 'web-speech'|'manual'|'native' }}
 */
export const useWakeWordOkeyKayra = (opciones = {}) => {
  const config =
    typeof opciones === 'function' ? { onWakeWord: opciones } : opciones || {};
  const {
    onWakeWord,
    enabled = true,
    cooldownMs = COOLDOWN_WAKE_WORD_MS,
    nativeEngine = null,
  } = config;

  const soportaWebInicial = Boolean(obtenerConstructorSpeechWeb());
  const soportaMotorNativo = Platform.OS !== 'web' && Boolean(nativeEngine?.start);

  const [isSupported, setIsSupported] = useState(
    soportaWebInicial || soportaMotorNativo,
  );
  const [isListening, setIsListening] = useState(false);
  const [mode, setMode] = useState(() => {
    if (soportaWebInicial) return 'web-speech';
    if (soportaMotorNativo) return 'native';
    return 'manual';
  });

  const [pausadoPorGrabacion, setPausadoPorGrabacion] = useState(
    () => wakeWordPausadoPorGrabacion,
  );

  useEffect(() => {
    const actualizar = (valor) => setPausadoPorGrabacion(valor);
    listenersPausaWakeWord.add(actualizar);
    setPausadoPorGrabacion(wakeWordPausadoPorGrabacion);
    return () => {
      listenersPausaWakeWord.delete(actualizar);
    };
  }, []);

  const escuchaActiva = enabled && !pausadoPorGrabacion;

  const onWakeWordRef = useRef(onWakeWord);
  const lastWakeAtRef = useRef(0);

  useEffect(() => {
    onWakeWordRef.current = onWakeWord;
  }, [onWakeWord]);

  useEffect(() => {
    const SpeechConstructor = obtenerConstructorSpeechWeb();

    // Ruta Celular (Android / iOS) o navegadores sin Web Speech API.
    if (!SpeechConstructor) {
      if (Platform.OS !== 'web' && nativeEngine?.start) {
        setIsSupported(true);
        setMode('native');
        if (!escuchaActiva) {
          setIsListening(false);
          return undefined;
        }
        let activoNativo = true;
        const notificarActivacionNativa = (frase = 'okey kayra') => {
          if (!activoNativo) return;
          const ahora = Date.now();
          if (ahora - lastWakeAtRef.current < cooldownMs) return;
          lastWakeAtRef.current = ahora;
          onWakeWordRef.current?.({
            phrase: frase,
            timestamp: ahora,
            mode: 'native',
          });
        };
        try {
          nativeEngine.start({
            onWakeWord: () => notificarActivacionNativa('okey kayra'),
            onTranscript: (texto) => {
              const frase = detectarWakeWordOkeyKayra(texto);
              if (frase) notificarActivacionNativa(frase);
            },
          });
          setIsListening(true);
        } catch {
          setIsSupported(false);
          setIsListening(false);
          setMode('manual');
        }
        return () => {
          activoNativo = false;
          setIsListening(false);
          try {
            nativeEngine.stop?.();
          } catch {
            // Limpieza silenciosa del adaptador nativo.
          }
        };
      }

      setIsSupported(false);
      setIsListening(false);
      setMode('manual');
      return undefined;
    }

    // Ruta Web con SpeechRecognition / webkitSpeechRecognition.
    setIsSupported(true);
    setMode('web-speech');

    if (!escuchaActiva) {
      setIsListening(false);
      return undefined;
    }

    let activo = true;
    let bloqueado = false;
    let idiomaActual = IDIOMA_PRINCIPAL;
    let fallbackIdiomaAplicado = false;
    let reinicioPorActivacion = false;
    let ultimoErrorFueRed = false;
    let temporizadorReinicio = null;

    let recognition = null;
    try {
      recognition = new SpeechConstructor();
    } catch {
      setIsSupported(false);
      setIsListening(false);
      setMode('manual');
      return undefined;
    }

    recognition.continuous = true;
    recognition.interimResults = true;

    const documentoEnSegundoPlano = () =>
      typeof document !== 'undefined' && document.visibilityState === 'hidden';

    const detenerReconocimientoSilencioso = (inmediato = false) => {
      try {
        if (inmediato && typeof recognition.abort === 'function') {
          recognition.abort();
        } else {
          recognition.stop();
        }
      } catch {
        // El navegador puede haber cerrado ya la sesión de audio.
      }
    };

    const iniciarEscucha = () => {
      if (!activo || bloqueado || documentoEnSegundoPlano()) return;

      try {
        recognition.lang = idiomaActual;
      } catch {
        idiomaActual = IDIOMA_RESPALDO;
        fallbackIdiomaAplicado = true;
        try {
          recognition.lang = IDIOMA_RESPALDO;
        } catch {
          // Conserva el idioma por defecto del motor del navegador.
        }
      }

      try {
        recognition.start();
      } catch (err) {
        const nombreError = String(err?.name || '');
        if (nombreError === 'InvalidStateError') {
          return;
        }
        if (!fallbackIdiomaAplicado && idiomaActual === IDIOMA_PRINCIPAL) {
          fallbackIdiomaAplicado = true;
          idiomaActual = IDIOMA_RESPALDO;
          if (temporizadorReinicio) clearTimeout(temporizadorReinicio);
          temporizadorReinicio = setTimeout(iniciarEscucha, REINTENTO_ESCUCHA_MS);
          return;
        }
        bloqueado = true;
        setIsListening(false);
      }
    };

    recognition.onstart = () => {
      if (!activo) return;
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      if (!activo || !event?.results) return;
      const indiceBase =
        typeof event.resultIndex === 'number' ? Math.max(0, event.resultIndex - 1) : 0;
      let fragmento = '';
      for (let i = indiceBase; i < event.results.length; i += 1) {
        const texto = event.results[i]?.[0]?.transcript || '';
        if (texto) fragmento += `${texto} `;
      }

      const fraseDetectada = detectarWakeWordOkeyKayra(fragmento);
      if (!fraseDetectada) return;

      const ahora = Date.now();
      if (ahora - lastWakeAtRef.current < cooldownMs) return;

      lastWakeAtRef.current = ahora;
      reinicioPorActivacion = true;
      setIsListening(false);
      // Libera el micrófono de inmediato antes de navegar a la pantalla del asistente.
      detenerReconocimientoSilencioso(true);
      onWakeWordRef.current?.({
        phrase: fraseDetectada,
        timestamp: ahora,
        mode: 'web-speech',
      });
    };

    recognition.onerror = (event) => {
      if (!activo) return;
      const codigo = String(event?.error || '');

      if (codigo === 'language-not-supported') {
        if (!fallbackIdiomaAplicado && idiomaActual === IDIOMA_PRINCIPAL) {
          fallbackIdiomaAplicado = true;
          idiomaActual = IDIOMA_RESPALDO;
          return;
        }
        bloqueado = true;
        setIsListening(false);
        return;
      }

      if (
        codigo === 'not-allowed' ||
        codigo === 'service-not-allowed' ||
        codigo === 'audio-capture'
      ) {
        bloqueado = true;
        setIsListening(false);
        return;
      }

      if (codigo === 'network') {
        ultimoErrorFueRed = true;
      }
    };

    recognition.onend = () => {
      if (!activo) return;
      setIsListening(false);
      if (bloqueado || documentoEnSegundoPlano()) return;

      const demora = reinicioPorActivacion
        ? cooldownMs
        : ultimoErrorFueRed
          ? REINTENTO_RED_MS
          : REINTENTO_ESCUCHA_MS;

      reinicioPorActivacion = false;
      ultimoErrorFueRed = false;

      if (temporizadorReinicio) clearTimeout(temporizadorReinicio);
      temporizadorReinicio = setTimeout(iniciarEscucha, demora);
    };

    const manejarCambioVisibilidad = () => {
      if (!activo || bloqueado) return;
      if (documentoEnSegundoPlano()) {
        if (temporizadorReinicio) {
          clearTimeout(temporizadorReinicio);
          temporizadorReinicio = null;
        }
        setIsListening(false);
        detenerReconocimientoSilencioso(true);
      } else {
        if (temporizadorReinicio) clearTimeout(temporizadorReinicio);
        temporizadorReinicio = setTimeout(iniciarEscucha, REINTENTO_ESCUCHA_MS);
      }
    };

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', manejarCambioVisibilidad);
    }

    iniciarEscucha();

    return () => {
      activo = false;
      if (temporizadorReinicio) {
        clearTimeout(temporizadorReinicio);
        temporizadorReinicio = null;
      }
      if (
        typeof document !== 'undefined' &&
        typeof document.removeEventListener === 'function'
      ) {
        document.removeEventListener('visibilitychange', manejarCambioVisibilidad);
      }
      recognition.onstart = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      detenerReconocimientoSilencioso(true);
    };
  }, [escuchaActiva, cooldownMs, nativeEngine]);

  return {
    isListening,
    isSupported,
    mode,
  };
};
