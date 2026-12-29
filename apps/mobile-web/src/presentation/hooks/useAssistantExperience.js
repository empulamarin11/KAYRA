import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Vibration } from 'react-native';
import { assistantComposition } from '../../infrastructure/composition/assistantComposition.js';

const COMMANDS_BY_ROLE = Object.freeze({
  Portadora: Object.freeze([
    { id: 'alert', intent: 'AVISAR_CIRCULO', label: 'Avisar a mamá', icon: 'phone', tone: 'rose', action: 'command' },
    { id: 'hug', intent: 'ENVIAR_ABRAZO', label: 'Enviar abrazo', icon: 'hug', tone: 'peach', action: 'command' },
    { id: 'read', intent: 'LEER_EN_VOZ_ALTA', label: 'Leer en voz alta', icon: 'speaker', tone: 'mint', action: 'read' },
    { id: 'back', intent: 'VOLVER', label: 'Volver', icon: 'back', tone: 'neutral', action: 'back' },
  ]),
  Cuidadora: Object.freeze([
    { id: 'alert', intent: 'SOLICITAR_LLAMADA', label: 'Avisar a Camila', icon: 'phone', tone: 'rose', action: 'command' },
    { id: 'hug', intent: 'ENVIAR_ABRAZO', label: 'Enviar abrazo', icon: 'hug', tone: 'peach', action: 'command' },
    { id: 'read', intent: 'LEER_EN_VOZ_ALTA', label: 'Leer en voz alta', icon: 'speaker', tone: 'mint', action: 'read' },
    { id: 'back', intent: 'VOLVER', label: 'Volver', icon: 'back', tone: 'neutral', action: 'back' },
  ]),
});

const normalizeRole = (role) => (role === 'Cuidadora' ? 'Cuidadora' : 'Portadora');
const normalizePhrase = (phrase) => String(phrase || '')
  .trim()
  .toLocaleLowerCase('es')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '');

/**
 * Hook de A1/B1 con escucha guiada: recibe el rol de la ruta, obtiene identidades
 * y ejecuta comandos/guías por assistantComposition; en web usa SpeechRecognition,
 * y cuando no hay micrófono abre dictado de teclado con envío tras 1600 ms de silencio.
 * Expone transcripción, estado de escucha, acciones táctiles, lectura accesible y consultas.
 */
export const useAssistantExperience = (role = 'Portadora', { onNavigate } = {}) => {
  const activeRole = normalizeRole(role);
  const quickCommands = useMemo(() => COMMANDS_BY_ROLE[activeRole], [activeRole]);
  const [viewState, setViewState] = useState('inicio');
  const [guideSteps, setGuideSteps] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [responseMessage, setResponseMessage] = useState('');
  const [alertPending, setAlertPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [origen, setOrigen] = useState(null);
  const [confirmadoPorServidor, setConfirmadoPorServidor] = useState(false);
  const [estadoEntrega, setEstadoEntrega] = useState(null);
  const [lastCarrierActivity, setLastCarrierActivity] = useState(null);

  // `listening` nace activo, de modo que el orbe ya comunica escucha al primer render.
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
  const sendingRef = useRef(false);

  const announce = useCallback((message) => {
    AccessibilityInfo.announceForAccessibility(message);
  }, []);

  const getIdentityContext = useCallback(() => (
    assistantComposition.obtenerContextoAsistente()
  ), []);

  // Al abrir B1 recupera del adaptador/caché local el mensaje más reciente de Portadora.
  useEffect(() => {
    if (activeRole !== 'Cuidadora') {
      setLastCarrierActivity(null);
      return undefined;
    }
    let mounted = true;
    assistantComposition.obtenerUltimaActividadAsistente()
      .then((activity) => { if (mounted) setLastCarrierActivity(activity); })
      .catch(() => { if (mounted) setLastCarrierActivity(null); });
    return () => { mounted = false; };
  }, [activeRole]);

  const executeCommand = useCallback(async (intent, parameters = {}) => {
    const isCarrierConfirmableAction = activeRole === 'Portadora'
      && ['AVISAR_CIRCULO', 'ENVIAR_ABRAZO'].includes(intent);
    const destinatario = activeRole === 'Cuidadora' ? 'Camila' : 'Mamá Elena';
    const sentAt = new Date().toISOString();
    if (isCarrierConfirmableAction) {
      setListening(false);
      transcriptRef.current = '';
      setTranscript('');
      try { recognitionRef.current?.stop(); } catch { /* Puede haberse detenido al terminar el dictado. */ }
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
      setOrigen(null);
      setConfirmadoPorServidor(false);
      setEstadoEntrega('enviando');
      setConfirmation({
        tipo: intent === 'ENVIAR_ABRAZO' ? 'abrazo' : 'aviso',
        enviadoEn: sentAt,
        estado: 'enviando',
        origen: null,
        confirmadoPorServidor: false,
        estadoEntrega: 'enviando',
      });
      setViewState('aviso_enviado');
    }
    setIsLoading(true);
    setErrorMessage('');
    try {
      const identity = getIdentityContext();
      const parametrosComando = intent === 'AVISAR_CIRCULO'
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
      const esAviso = intent === 'AVISAR_CIRCULO';
      const aviso = esAviso ? result?.aviso : null;
      const origenResultado = esAviso
        ? (aviso?.origen || result?.origen || null)
        : (result?.origen || null);
      const confirmadoResultado = esAviso
        ? Boolean(aviso ? aviso.confirmadoPorServidor : result?.confirmadoPorServidor)
        : Boolean(result?.confirmadoPorServidor);
      const estadoResultado = esAviso
        ? (aviso?.estado || (aviso?.registrado ? 'registrado' : aviso?.pendiente ? 'pendiente_sincronizacion' : 'no_registrado'))
        : (result?.estado || (confirmadoResultado ? 'registrado' : origenResultado === 'local_pendiente' ? 'pendiente_sincronizacion' : null));
      const esLocalPendiente = origenResultado === 'local_pendiente' && !confirmadoResultado;
      const mensajeLocal = estadoResultado === 'no_registrado'
        ? `No se pudo registrar la acción en este dispositivo ni enviarla a ${destinatario}.`
        : `Pendiente de sincronizar con el servidor. Aún no se ha enviado a ${destinatario}.`;
      const message = esLocalPendiente
        ? mensajeLocal
        : result?.respuesta?.mensaje || 'Comando procesado.';
      setOrigen(origenResultado);
      setConfirmadoPorServidor(confirmadoResultado);
      setEstadoEntrega(estadoResultado);
      setResponseMessage(message);
      announce(message);
      Vibration.vibrate([0, 12, 45, 12]);

      if (isCarrierConfirmableAction && result?.respuesta?.reconocida) {
        const activity = await assistantComposition.obtenerUltimaActividadAsistente();
        if (activity) setLastCarrierActivity(activity);
        const estadoFinal = estadoResultado || activity?.estado || 'pendiente_sincronizacion';
        setAlertPending(estadoFinal === 'pendiente' || estadoFinal === 'pendiente_sincronizacion');
        const titulo = esLocalPendiente
          ? estadoFinal === 'no_registrado' ? 'No se pudo guardar la acción' : 'Guardado en este dispositivo'
          : null;
        const detalle = esLocalPendiente
          ? mensajeLocal
          : intent === 'ENVIAR_ABRAZO'
            ? `Abrazo enviado a ${destinatario}.`
            : `Aviso enviado a ${destinatario}: Necesito hablar contigo.`;
        setConfirmation({
          tipo: intent === 'ENVIAR_ABRAZO' ? 'abrazo' : 'aviso',
          enviadoEn: activity?.enviadoEn || sentAt,
          estado: estadoFinal,
          origen: origenResultado,
          confirmadoPorServidor: confirmadoResultado,
          estadoEntrega: estadoFinal,
          titulo,
          mensaje: detalle,
          detalle,
        });
        setViewState('aviso_enviado');
      } else if (isCarrierConfirmableAction) {
        setConfirmation(null);
        setOrigen(null);
        setConfirmadoPorServidor(false);
        setEstadoEntrega(null);
        setViewState('inicio');
      }
      return result;
    } catch (error) {
      const message = error?.message || 'No pudimos completar la acción. Inténtalo otra vez.';
      setErrorMessage(message);
      announce(message);
      setOrigen(null);
      setConfirmadoPorServidor(false);
      setEstadoEntrega('error');
      if (isCarrierConfirmableAction) {
        setConfirmation(null);
        setViewState('inicio');
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [activeRole, announce, getIdentityContext]);

  const loadGuide = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const steps = await assistantComposition.obtenerGuiaAsistente.ejecutar(activeRole);
      setGuideSteps(steps);
      setViewState('guia');
      const firstStep = steps[0];
      announce(firstStep ? `Guía visual. Paso 1 de ${steps.length}: ${firstStep.titulo}. ${firstStep.instruccion}` : 'Guía visual cargada.');
      return steps;
    } catch (error) {
      const message = error?.message || 'No se pudo cargar la guía.';
      setErrorMessage(message);
      announce(message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [activeRole, announce]);

  const readGuideAloud = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const steps = await assistantComposition.obtenerGuiaAsistente.ejecutar(activeRole);
      const spokenGuide = steps.map((step) => `Paso ${step.numero}: ${step.titulo}. ${step.instruccion}`).join('. ');
      const message = spokenGuide || 'Okey KAYRA está aquí para ayudarte. Usa los botones para avisar, recibir apoyo o volver.';
      setGuideSteps(steps);
      setResponseMessage('La guía se leyó en voz alta.');
      announce(message);
      Vibration.vibrate([0, 12, 45, 12]);
      return steps;
    } catch (error) {
      const message = error?.message || 'No se pudo leer la guía.';
      setErrorMessage(message);
      announce(message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [activeRole, announce]);

  const askPreventiveQuestion = useCallback((question) => {
    const normalized = normalizePhrase(question);
    const message = normalized.includes('segura')
      ? 'No puedo confirmar por mí sola que una zona sea segura. Revisa la ubicación y las indicaciones disponibles, y contacta a tu círculo si tienes dudas o te sientes en riesgo.'
      : normalized.includes('descanso') || normalized.includes('dormir')
        ? 'No tengo una medición de descanso confirmada en esta consulta. Si te sientes cansada o mal, detente en un lugar seguro y contacta a tu círculo de cuidado.'
        : 'No puedo verificar esa consulta puntual desde esta pantalla. Si hay peligro inmediato, busca un lugar seguro y contacta a una persona de confianza o a los servicios de emergencia.';
    setErrorMessage('');
    setResponseMessage(message);
    announce(message);
    return message;
  }, [announce]);

  const runQuickAction = useCallback((command) => {
    if (command.action === 'read') return readGuideAloud();
    if (command.action === 'back') return { navigation: 'home' };
    const parameters = command.intent === 'AVISAR_CIRCULO'
      ? { mensaje: 'Necesito hablar contigo' }
      : command.parameters || {};
    return executeCommand(command.intent, parameters);
  }, [executeCommand, readGuideAloud]);

  const executeFreeText = useCallback(async (text) => {
    const normalized = normalizePhrase(text);
    if (!normalized) return null;
    const command = quickCommands.find((item) => {
      if (item.action === 'back') return /\b(volver|regresar|volver a casa)\b/.test(normalized);
      if (item.action === 'read') return /\b(leer|lee|mensajes|voz alta|guia)\b/.test(normalized);
      if (item.id === 'alert') return /\b(avisar|avisa|aviso|alerta|llegue|necesito hablar|quiero hablar)\b/.test(normalized);
      if (item.id === 'hug') return /\b(abraz|abrazo|abraza)\b/.test(normalized);
      return item.label.toLocaleLowerCase('es').split(/\s+/).some((term) => term.length > 3 && normalized.includes(normalizePhrase(term)));
    });
    if (!command) {
      const message = 'No reconocí esa frase. Puedes decir Avisar, Enviar abrazo, Leer mensajes o Volver.';
      setErrorMessage(message);
      announce(message);
      return null;
    }
    if (command.action === 'read') return readGuideAloud();
    if (command.action === 'back') {
      announce('Volviendo a la pantalla anterior.');
      onNavigate?.('home');
      return { navigation: 'home' };
    }
    const parameters = command.intent === 'AVISAR_CIRCULO'
      ? { mensaje: 'Necesito hablar contigo', fraseReconocida: String(text).trim() }
      : { texto: String(text).trim() };
    return executeCommand(command.intent, parameters);
  }, [announce, executeCommand, onNavigate, quickCommands, readGuideAloud]);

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

  const updateFallbackText = useCallback((text) => {
    fallbackTextRef.current = text;
    setFallbackText(text);
    setListening(Boolean(text.trim()));
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (!text.trim()) return;
    silenceTimerRef.current = setTimeout(() => {
      sendFallbackText();
    }, 1600);
  }, [sendFallbackText]);

  const openKeyboardFallback = useCallback(() => {
    setFallbackInputOpen(true);
    setListening(true);
  }, []);

  const startSpeechRecognition = useCallback(() => {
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
      setErrorMessage('No se pudo abrir el micrófono. Puedes dictar con el teclado.');
      return false;
    }
  }, [openKeyboardFallback]);

  const toggleListening = useCallback(() => {
    if (!speechSupportedRef.current || !recognitionRef.current) {
      if (fallbackInputOpen && fallbackTextRef.current.trim()) return sendFallbackText();
      openKeyboardFallback();
      return null;
    }
    if (listening) {
      const hasTranscript = Boolean(transcriptRef.current.trim());
      setListening(false);
      try { recognitionRef.current.stop(); } catch { /* El reconocimiento pudo finalizar entre eventos. */ }
      return hasTranscript ? dispatchVoiceTranscript() : null;
    }
    return startSpeechRecognition();
  }, [dispatchVoiceTranscript, fallbackInputOpen, listening, openKeyboardFallback, sendFallbackText, startSpeechRecognition]);

  // Arranca el reconocimiento web al abrir la pantalla; las rutas nativas caen al teclado.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      setSpeechStatus('keyboard');
      setListening(false);
      return undefined;
    }
    const SpeechRecognitionConstructor = window.SpeechRecognition || window.webkitSpeechRecognition;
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
      try { recognition.stop(); } catch { /* onend se ocupa del cierre si ya se detuvo. */ }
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
        setFallbackInputOpen(true);
        setErrorMessage('No se pudo acceder al micrófono. Dicta con el teclado y el mensaje se enviará al terminar.');
        announce('No se pudo acceder al micrófono. Se abrirá el dictado con teclado.');
      } else if (event.error !== 'no-speech') {
        setErrorMessage('La escucha se interrumpió. Toca el orbe para intentarlo de nuevo.');
      }
    };

    try {
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      speechSupportedRef.current = false;
      setSpeechStatus('keyboard');
      setListening(false);
      setFallbackInputOpen(true);
      setErrorMessage('El navegador no pudo iniciar el micrófono. Puedes dictar con el teclado.');
    }

    return () => {
      recognition.onresult = null;
      recognition.onspeechend = null;
      recognition.onend = null;
      recognition.onerror = null;
      try { recognition.stop(); } catch { /* La limpieza no falla si el motor ya terminó. */ }
      if (recognitionRef.current === recognition) recognitionRef.current = null;
      speechSupportedRef.current = false;
    };
  }, [announce, dispatchVoiceTranscript]);

  // El temporizador de dictado se limpia al desmontar para no enviar una pantalla cerrada.
  useEffect(() => () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
  }, []);

  const sendQuickAlert = useCallback((message = 'Necesito apoyo, por favor.') => (
    executeCommand('AVISAR_CIRCULO', { mensaje: message })
  ), [executeCommand]);

  const repeatGuide = useCallback(() => {
    const message = guideSteps.map((step) => `Paso ${step.numero}: ${step.titulo}. ${step.instruccion}`).join('. ');
    if (message) announce(message);
  }, [announce, guideSteps]);

  const returnToHome = useCallback(() => {
    setViewState('inicio');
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
    executeCommand,
    executeFreeText,
    runQuickAction,
    loadGuide,
    readGuideAloud,
    askPreventiveQuestion,
    sendQuickAlert,
    repeatGuide,
    returnToHome,
    guideSteps,
    isLoading,
    responseMessage,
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
