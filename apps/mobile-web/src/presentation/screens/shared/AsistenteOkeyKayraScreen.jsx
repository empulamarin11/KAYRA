import React, { useCallback, useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { useAssistantExperience } from '../../hooks/useAssistantExperience.js';
import { AsistenteOkeyKayraGuideScreen } from './AsistenteOkeyKayraGuideScreen.jsx';

const COMMAND_PALETTE = Object.freeze({
  rose: { background: '#FCE4E8', foreground: '#9E1C36' },
  peach: { background: '#FDF0DC', foreground: '#0E6F68' },
  mint: { background: '#E3F4EE', foreground: '#0E5A54' },
  neutral: { background: '#F5F7F6', foreground: '#0E5A54' },
});

/**
 * Pantalla de Inicio fiel a A1 (#29:144) y B1 (#29:354), con confirmación A1
 * (#29:280) y acceso a sus guías. El rol viene de Expo Router y el estado/respuestas
 * de los casos de uso llegan por useAssistantExperience; los botones ejecutan acción,
 * lectura accesible, guía, navegación o despliegue de consultas preventivas.
 */
export const AsistenteOkeyKayraScreen = ({ role = 'Portadora' }) => {
  const router = useRouter();
  const [reduceMotion, setReduceMotion] = useState(false);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [pulse] = useState(() => new Animated.Value(0));
  const isCaregiver = role === 'Cuidadora';
  const homeRoute = isCaregiver ? '/(caregiver)' : '/(carrier)';
  const navigateFromVoice = useCallback((destination) => {
    if (destination === 'home') router.replace(homeRoute);
  }, [homeRoute, router]);
  const experience = useAssistantExperience(role, { onNavigate: navigateFromVoice });

  // Respeta la preferencia del dispositivo para reducir movimiento sin quitar el orbe.
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  // Enciende las ondas blancas solo mientras escucha, respetando la preferencia de movimiento.
  useEffect(() => {
    if (reduceMotion || !experience.listening) {
      pulse.setValue(0);
      return undefined;
    }
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 850, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(pulse, { toValue: 0, duration: 850, useNativeDriver: Platform.OS !== 'web' }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [experience.listening, pulse, reduceMotion]);

  const returnToRoleHome = () => {
    experience.returnToHome();
    router.replace(homeRoute);
  };

  const submitQuestion = () => {
    const question = questionText.trim();
    if (!question) return;
    experience.askPreventiveQuestion(question);
    setQuestionText('');
  };

  if (experience.viewState === 'guia') {
    return (
      <AsistenteOkeyKayraGuideScreen
        role={experience.activeRole}
        steps={experience.guideSteps}
        onBack={experience.returnToHome}
        onRepeat={experience.repeatGuide}
      />
    );
  }

  if (experience.viewState === 'aviso_enviado') {
    const confirmation = experience.confirmation;
    const origenConfirmacion = confirmation?.origen ?? experience.origen;
    const esLocalPendiente = origenConfirmacion === 'local_pendiente';
    const estadoConfirmacion = confirmation?.estado ?? experience.estadoEntrega;
    const noRegistrado = estadoConfirmacion === 'no_registrado';
    const enProgreso = estadoConfirmacion === 'enviando' && !origenConfirmacion;
    const esAbrazo = confirmation?.tipo === 'abrazo';
    const destinatario = experience.activeRole === 'Cuidadora' ? 'Camila' : 'Mamá Elena';
    const guardadoLocal = esLocalPendiente && !noRegistrado && !enProgreso;
    const titulo = noRegistrado
      ? 'No se pudo guardar la acción'
      : guardadoLocal
        ? 'Guardado en este dispositivo'
        : enProgreso
          ? esAbrazo ? 'Preparando abrazo…' : 'Preparando aviso…'
          : esAbrazo ? 'Abrazo enviado' : 'Aviso enviado';
    const detalle = noRegistrado
      ? `No fue posible registrarlo en este dispositivo ni enviarlo a ${destinatario}.`
      : guardadoLocal
        ? `Pendiente de sincronizar con el servidor. Aún no se ha enviado a ${destinatario}.`
        : enProgreso
          ? esAbrazo ? 'Registrando el abrazo…' : 'Registrando el aviso…'
          : esAbrazo ? `${destinatario} recibirá tu abrazo.` : `${destinatario} verá tu aviso`;
    const etiqueta = guardadoLocal
      ? 'GUARDADO LOCALMENTE'
      : noRegistrado
        ? 'NO REGISTRADO'
        : esAbrazo ? `ABRAZO PARA ${destinatario.toUpperCase()}` : `AVISO PARA ${destinatario.toUpperCase()}`;
    const esTonoInformativo = guardadoLocal || noRegistrado;
    const colorAcento = esTonoInformativo ? '#B45309' : colors.primaryTeal;
    return (
      <ScrollView contentContainerStyle={styles.confirmationScreen} showsVerticalScrollIndicator={false}>
        <Header role={experience.activeRole} />
        <CardSurface radius="feature" padding={spacing.xl} style={styles.confirmationCard}>
          <View style={[styles.confirmationHalo, esTonoInformativo && styles.confirmationHaloInformativo]}>
            {esAbrazo
              ? <CommandIcon name="hug" color={colorAcento} />
              : <Typography style={[styles.alertEmoji, { color: colorAcento }]}>{esTonoInformativo ? '!' : '✓'}</Typography>}
          </View>
          <Typography variant="micro" color={colorAcento} align="center">
            {etiqueta}
          </Typography>
          <Typography variant="h1" align="center" style={[styles.confirmationTitle, esTonoInformativo && styles.confirmationTitleInformativo]}>
            {titulo}
          </Typography>
          <Typography variant="body" color={esTonoInformativo ? '#B45309' : colors.mutedText} align="center" accessibilityLiveRegion="polite">
            {detalle}
          </Typography>
          {confirmation?.estado === 'pendiente' && !esLocalPendiente ? (
            <Typography variant="caption" color={colors.primaryTeal} align="center">
              Pendiente de sincronización.
            </Typography>
          ) : null}
          {confirmation?.enviadoEn ? (
            <Typography variant="caption" color={colors.mutedText}>
              {new Date(confirmation.enviadoEn).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}
            </Typography>
          ) : null}
        </CardSurface>
        <View style={styles.followUp}>
          <Button label="Volver a Hoy" onPress={returnToRoleHome} />
        </View>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Header role={experience.activeRole} />

        <View style={styles.hero}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={experience.listening ? 'Detener escucha y enviar lo reconocido' : 'Iniciar escucha de Okey KAYRA'}
            accessibilityHint={experience.speechStatus === 'keyboard' ? 'Abre el dictado del teclado o envía el texto capturado.' : 'Toca mientras hablas para enviar la frase reconocida.'}
            onPress={experience.toggleListening}
            style={styles.orbTouch}
          >
            <View style={styles.listeningArea}>
              {experience.listening ? (
                <Animated.View
                  aria-hidden={true}
                  style={[
                    styles.waveRing,
                    {
                      opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.38, 0.78] }),
                      transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.1] }) }],
                    },
                  ]}
                />
              ) : null}
              <ListeningOrb listening={experience.listening} pulse={pulse} />
            </View>
          </Pressable>
          <Typography variant="micro" color={colors.primaryTeal} align="center">ASISTENTE</Typography>
          <Typography variant="display" align="center" style={styles.heroTitle}>Okey KAYRA</Typography>
          <Typography variant="body" color={colors.mutedText} align="center" style={styles.heroDescription}>
            {isCaregiver
              ? 'Hola, estoy aquí. Puedes avisar a Camila, enviar un abrazo o leer mensajes.'
              : 'Hola, estoy aquí. Di: Avisar a mamá, Enviar abrazo o Leer mensajes.'}
          </Typography>
          {experience.speechStatus === 'speech' ? (
            <Typography variant="caption" color={colors.primaryTeal} align="center" style={styles.voiceGuidance} accessibilityLiveRegion="polite">
              {experience.listening
                ? experience.transcript
                  ? `Escuchando: «${experience.transcript}»...`
                  : `Hola, estoy escuchando. Puedes decir: Avisar a ${isCaregiver ? 'Camila' : 'mamá'}, Enviar abrazo, Leer mensajes o Volver.`
                : 'Toca el orbe para volver a escuchar.'}
            </Typography>
          ) : experience.speechStatus === 'detecting' ? (
            <Typography variant="caption" color={colors.primaryTeal} align="center" style={styles.voiceGuidance}>
              Hola, estoy escuchando. Puedes decir: Avisar, Enviar abrazo, Leer mensajes o Volver.
            </Typography>
          ) : (
            <Pressable onPress={experience.openKeyboardFallback} accessibilityRole="button" style={styles.fallbackPrompt}>
              <Typography variant="caption" color={colors.primaryTeal} align="center">
                Toca para dictar con tu teclado; se enviará solo al terminar de hablar
              </Typography>
            </Pressable>
          )}
          {experience.fallbackInputOpen ? (
            <TextInput
              accessibilityLabel="Dictado de voz para Okey KAYRA"
              accessibilityHint="Dicta con el micrófono del teclado. Se enviará al terminar de hablar."
              autoFocus
              value={experience.fallbackText}
              onChangeText={experience.updateFallbackText}
              onSubmitEditing={experience.sendFallbackText}
              placeholder="Toca el micrófono del teclado para dictar"
              placeholderTextColor="#77918B"
              returnKeyType="send"
              enterKeyHint="send"
              submitBehavior="submit"
              style={styles.fallbackInput}
              selectionColor={colors.primaryTeal}
            />
          ) : null}
          {experience.errorMessage ? (
            <Typography variant="caption" color={colors.empathyCoral} align="center" accessibilityLiveRegion="assertive">{experience.errorMessage}</Typography>
          ) : null}
        </View>

        {isCaregiver && experience.lastCarrierActivity ? (
          <LastCarrierActivityCard
            activity={experience.lastCarrierActivity}
            onSendHug={() => experience.executeCommand('ENVIAR_ABRAZO')}
            onRequestCall={() => experience.executeCommand('SOLICITAR_LLAMADA')}
            loading={experience.isLoading}
          />
        ) : null}

        <View style={styles.commandList}>
          {experience.quickCommands.map((command) => (
            <QuickActionButton
              key={command.id}
              command={command}
              disabled={experience.isLoading}
              onPress={() => {
                if (command.action === 'back') returnToRoleHome();
                else experience.runQuickAction(command);
              }}
            />
          ))}
        </View>

        <View style={styles.consultation}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: consultationOpen }}
            accessibilityLabel="¿Tienes una consulta sobre tu seguridad o descanso?"
            onPress={() => setConsultationOpen((open) => !open)}
            style={({ pressed }) => [styles.consultationPill, pressed && styles.pressed]}
          >
            <Typography variant="caption" color={colors.primaryTeal} style={styles.consultationLabel}>
              ¿Tienes una consulta sobre tu seguridad o descanso?
            </Typography>
            <Typography variant="bodyBold" color={colors.primaryTeal}>{consultationOpen ? '−' : '+'}</Typography>
          </Pressable>
          {consultationOpen ? (
            <View style={styles.consultationDetails}>
              <Typography variant="caption" color={colors.mutedText}>
                Elige una consulta preventiva. Okey KAYRA no sustituye una valoración de emergencia.
              </Typography>
              <View style={styles.questionList}>
                <QuestionButton label="¿Voy por una zona segura?" onPress={() => experience.askPreventiveQuestion('¿Voy por una zona segura?')} />
                <QuestionButton label="¿Cómo está mi descanso hoy?" onPress={() => experience.askPreventiveQuestion('¿Cómo está mi descanso hoy?')} />
              </View>
              <Typography variant="caption" color={colors.nightSlate}>¿Quieres preguntar algo puntual?</Typography>
              <View style={styles.questionInputRow}>
                <TextInput
                  accessibilityLabel="Pregunta puntual sobre seguridad o descanso"
                  value={questionText}
                  onChangeText={setQuestionText}
                  onSubmitEditing={submitQuestion}
                  placeholder="Escribe tu consulta"
                  placeholderTextColor="#77918B"
                  returnKeyType="send"
                  enterKeyHint="send"
                  submitBehavior="submit"
                  style={styles.questionInput}
                  selectionColor={colors.primaryTeal}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Consultar a Okey KAYRA"
                  disabled={!questionText.trim()}
                  onPress={submitQuestion}
                  style={({ pressed }) => [styles.askButton, pressed && styles.pressed, !questionText.trim() && styles.disabled]}
                >
                  <Typography variant="caption" color={colors.white}>Consultar</Typography>
                </Pressable>
              </View>
              {experience.responseMessage ? (
                <Typography variant="caption" color={colors.primaryTeal} accessibilityLiveRegion="polite">{experience.responseMessage}</Typography>
              ) : null}
              <Button
                label="Ver guía paso a paso"
                variant="ghost"
                onPress={experience.loadGuide}
                loading={experience.isLoading}
                style={styles.guideLink}
              />
            </View>
          ) : null}
          {experience.errorMessage ? (
            <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="assertive">{experience.errorMessage}</Typography>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

/** Encabezado de A1/B1: conserva el isotipo oficial, saludo, rol e identidad del prototipo. */
const Header = ({ role }) => (
  <View style={styles.header}>
    <View style={styles.brandMark}><Typography variant="h2" color={colors.primaryTeal}>K</Typography></View>
    <View style={styles.identity}>
      <Typography variant="h2">{role === 'Cuidadora' ? 'Mamá Elena' : 'Hola, Camila'}</Typography>
      <Typography variant="micro" color={colors.mutedText}>{role} · ID: {role === 'Cuidadora' ? 'FAM-3018' : 'RKY-7429'}</Typography>
    </View>
    <View style={styles.headerPill}><Typography variant="micro" color={colors.primaryTeal}>🎙️ Okey KAYRA</Typography></View>
  </View>
);

/** Orbe orgánico A1/B1 hecho solo con View; cinco barras blancas se animan al escuchar. */
const ListeningOrb = ({ listening, pulse }) => {
  const barHeights = [14, 24, 36, 24, 14];
  return (
    <View style={styles.orbStack} aria-hidden={true}>
      <View style={styles.orbBody}>
        <View style={styles.orbHighlight} />
      </View>
      <View style={styles.orbWaves} pointerEvents="none">
        {barHeights.map((height, index) => (
          <Animated.View
            key={`onda-${index}`}
            style={[
              styles.audioBar,
              { height },
              {
                opacity: listening ? 1 : 0.72,
                transform: [{ scaleY: pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.38 + index * 0.08, 0.82 + (2 - Math.abs(2 - index)) * 0.16],
                }) }],
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

/** Botón táctil fiel a A1/B1; recibe acción/tono del hook y no añade flecha a la derecha. */
const QuickActionButton = ({ command, onPress, disabled }) => {
  const palette = COMMAND_PALETTE[command.tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={command.label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.commandButton, { backgroundColor: palette.background }, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <CommandIcon name={command.icon} color={palette.foreground} />
      <Typography variant="bodyBold" color={palette.foreground} style={styles.commandLabel}>{command.label}</Typography>
    </Pressable>
  );
};

/** Tarjeta B1 para la última actividad de Camila y sus dos respuestas por caso de uso. */
const LastCarrierActivityCard = ({ activity, onSendHug, onRequestCall, loading }) => {
  const isHug = activity.tipo === 'abrazo';
  const sentTime = activity.enviadoEn
    ? new Date(activity.enviadoEn).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })
    : '';
  const esRegistroLocal = activity.origen === 'local_pendiente';
  const deliveryLabel = esRegistroLocal
    ? 'Registro local de este dispositivo'
    : activity.estado === 'pendiente' || activity.estado === 'pendiente_sincronizacion'
      ? 'Pendiente de sincronización'
      : 'Registrado en el círculo';

  return (
    <CardSurface radius="card" padding={spacing.md} style={styles.lastActivityCard}>
      <View style={styles.lastActivityHeader}>
        <View style={styles.lastActivityIcon}>
          {isHug ? <CommandIcon name="hug" color={colors.primaryTeal} /> : <Typography variant="h2" color={colors.primaryTeal}>✓</Typography>}
        </View>
        <View style={styles.lastActivityText}>
          <Typography variant="bodyBold">Último aviso recibido de Camila</Typography>
          <Typography variant="caption" color={colors.mutedText}>{activity.mensaje}</Typography>
        </View>
      </View>
      <View style={styles.lastActivityMeta}>
        <Typography variant="micro" color={esRegistroLocal ? '#B45309' : colors.primaryTeal}>{deliveryLabel}</Typography>
        {sentTime ? <Typography variant="micro" color={colors.mutedText}>{sentTime}</Typography> : null}
      </View>
      <Button label="Enviar abrazo de vuelta" variant="outline" onPress={onSendHug} disabled={loading} />
      <Button label="Solicitar llamada" variant="outline" onPress={onRequestCall} disabled={loading} />
    </CardSurface>
  );
};

/** Iconografía A1/B1 construida solo con View para evitar el renderizador SVG en Web. */
const CommandIcon = ({ name, color }) => {
  if (name === 'phone') {
    return (
      <View style={styles.phoneIcon} aria-hidden={true}>
        <View style={[styles.phoneReceiver, styles.phoneReceiverTop, { borderColor: color }]} />
        <View style={[styles.phoneBridge, { borderColor: color }]} />
        <View style={[styles.phoneReceiver, styles.phoneReceiverBottom, { borderColor: color }]} />
      </View>
    );
  }
  if (name === 'hug') {
    return (
      <View style={styles.hugIcon} aria-hidden={true}>
        <View style={[styles.hugHead, styles.hugHeadLeft]} />
        <View style={[styles.hugHead, styles.hugHeadRight]} />
        <View style={[styles.hugBody, styles.hugBodyLeft]} />
        <View style={[styles.hugBody, styles.hugBodyRight]} />
        <View style={[styles.hugArm, styles.hugArmLeft]} />
        <View style={[styles.hugArm, styles.hugArmRight]} />
      </View>
    );
  }
  if (name === 'speaker') {
    return (
      <View style={styles.speakerIcon} aria-hidden={true}>
        <View style={[styles.speakerBox, { backgroundColor: color }]} />
        <View style={[styles.speakerCone, { borderLeftColor: color }]} />
        <View style={[styles.speakerWave, styles.speakerWaveInner, { borderRightColor: color }]} />
        <View style={[styles.speakerWave, styles.speakerWaveOuter, { borderRightColor: color }]} />
      </View>
    );
  }
  return (
    <View style={styles.backIcon} aria-hidden={true}>
      <View style={[styles.backArrowArm, styles.backArrowTop, { backgroundColor: color }]} />
      <View style={[styles.backArrowArm, styles.backArrowBottom, { backgroundColor: color }]} />
    </View>
  );
};

/** Consulta de expansión discreta y preguntas preventivas del inicio A1/B1. */
const QuestionButton = ({ label, onPress }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.questionButton, pressed && styles.pressed]}>
    <Typography variant="caption" color={colors.primaryTeal}>{label}</Typography>
  </Pressable>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flexGrow: 1, gap: spacing.md, paddingHorizontal: 20, paddingTop: spacing.xs, paddingBottom: spacing.xl, backgroundColor: '#F0FDF9' },
  confirmationScreen: { flexGrow: 1, gap: spacing.lg, paddingHorizontal: 20, paddingTop: spacing.xs, paddingBottom: spacing.xl, backgroundColor: '#F0FDF9' },
  header: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brandMark: { width: 46, height: 46, borderRadius: radii.card, backgroundColor: '#E7F7EF', alignItems: 'center', justifyContent: 'center' },
  identity: { flex: 1, gap: 2 },
  headerPill: { backgroundColor: '#CDEDE1', borderWidth: 1, borderColor: '#B6DDD0', borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 11 },
  hero: { minHeight: 333, alignItems: 'center', gap: spacing.xs, paddingTop: spacing.xs },
  orbTouch: { borderRadius: 100 },
  listeningArea: { width: 193, height: 191, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  waveRing: { position: 'absolute', width: 193, height: 193, borderRadius: 97, backgroundColor: '#BBEADD' },
  orbStack: { width: 176, height: 164, alignItems: 'center', justifyContent: 'center' },
  orbBody: { position: 'absolute', width: 153, height: 164, overflow: 'hidden', backgroundColor: '#0F766E', borderTopLeftRadius: 58, borderTopRightRadius: 81, borderBottomRightRadius: 52, borderBottomLeftRadius: 77, transform: [{ rotate: '-3deg' }] },
  orbHighlight: { position: 'absolute', top: -18, right: -14, width: 115, height: 105, borderRadius: 58, backgroundColor: '#10B981', opacity: 0.76, transform: [{ rotate: '26deg' }] },
  orbWaves: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  audioBar: { width: 5, borderRadius: 4, backgroundColor: '#FFFFFF' },
  heroTitle: { fontSize: 30, lineHeight: 36, marginTop: spacing.xs },
  heroDescription: { maxWidth: 315, lineHeight: 21, marginTop: spacing.xs },
  voiceGuidance: { maxWidth: 330, minHeight: 30, lineHeight: 18, marginTop: spacing.xs },
  fallbackPrompt: { maxWidth: 330, minHeight: 34, justifyContent: 'center', marginTop: spacing.xs },
  fallbackInput: { width: '100%', minHeight: 44, borderWidth: 1, borderColor: '#B6DDD0', borderRadius: 14, paddingHorizontal: spacing.md, paddingVertical: 9, color: colors.nightSlate, backgroundColor: '#FFFFFF', fontSize: 14, marginTop: spacing.xs },
  lastActivityCard: { gap: spacing.sm, borderColor: '#D5E8E1', backgroundColor: '#FCFEFD' },
  lastActivityHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  lastActivityIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#E3F4EE', alignItems: 'center', justifyContent: 'center' },
  lastActivityText: { flex: 1, gap: spacing.xs },
  lastActivityMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  phoneIcon: { width: 42, height: 42, position: 'relative' },
  phoneReceiver: { position: 'absolute', width: 14, height: 9, borderWidth: 2.5, borderRadius: 5 },
  phoneReceiverTop: { left: 8, top: 9, transform: [{ rotate: '-45deg' }] },
  phoneReceiverBottom: { right: 8, bottom: 9, transform: [{ rotate: '-45deg' }] },
  phoneBridge: { position: 'absolute', left: 13, top: 16, width: 17, height: 9, borderWidth: 2.5, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRadius: 6, transform: [{ rotate: '45deg' }] },
  hugIcon: { width: 46, height: 46, position: 'relative' },
  hugHead: { position: 'absolute', top: 5, width: 11, height: 11, borderRadius: 6 },
  hugHeadLeft: { left: 9, backgroundColor: '#0E6F68' },
  hugHeadRight: { right: 9, backgroundColor: '#E59500' },
  hugBody: { position: 'absolute', top: 19, width: 17, height: 23, borderTopLeftRadius: 9, borderTopRightRadius: 9, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  hugBodyLeft: { left: 5, backgroundColor: '#0E6F68', transform: [{ rotate: '-10deg' }] },
  hugBodyRight: { right: 5, backgroundColor: '#E59500', transform: [{ rotate: '10deg' }] },
  hugArm: { position: 'absolute', top: 22, width: 22, height: 6, borderRadius: 4 },
  hugArmLeft: { left: 7, backgroundColor: '#0E6F68', transform: [{ rotate: '28deg' }] },
  hugArmRight: { right: 7, backgroundColor: '#E59500', transform: [{ rotate: '-28deg' }] },
  speakerIcon: { width: 42, height: 42, position: 'relative', flexDirection: 'row', alignItems: 'center' },
  speakerBox: { width: 8, height: 15, marginLeft: 5, borderRadius: 2 },
  speakerCone: { width: 0, height: 0, borderTopWidth: 10, borderBottomWidth: 10, borderLeftWidth: 13, borderTopColor: 'transparent', borderBottomColor: 'transparent' },
  speakerWave: { position: 'absolute', borderRightWidth: 2.5, borderTopRightRadius: 14, borderBottomRightRadius: 14 },
  speakerWaveInner: { right: 7, width: 8, height: 22 },
  speakerWaveOuter: { right: 1, width: 14, height: 34 },
  backIcon: { width: 42, height: 42, position: 'relative', justifyContent: 'center' },
  backArrowArm: { position: 'absolute', left: 8, width: 19, height: 3.5, borderRadius: 2 },
  backArrowTop: { top: 13, transform: [{ rotate: '-45deg' }] },
  backArrowBottom: { bottom: 13, transform: [{ rotate: '45deg' }] },
  commandList: { gap: 10 },
  commandButton: { minHeight: 66, borderRadius: 20, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  commandLabel: { flex: 1, fontSize: 16 },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
  consultation: { gap: spacing.sm, paddingTop: spacing.xs },
  consultationPill: { minHeight: 42, borderRadius: radii.pill, borderWidth: 1, borderColor: '#D5E8E1', backgroundColor: '#F8FCFA', paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  consultationLabel: { flex: 1 },
  consultationDetails: { gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  questionList: { gap: spacing.xs },
  questionButton: { minHeight: 42, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: 14, borderWidth: 1, borderColor: '#C8E1D8', backgroundColor: '#F8FCFA' },
  questionInputRow: { minHeight: 46, flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  questionInput: { flex: 1, minHeight: 44, borderWidth: 1, borderColor: '#B6DDD0', borderRadius: 14, paddingHorizontal: spacing.md, paddingVertical: 9, color: colors.nightSlate, backgroundColor: colors.white, fontSize: 14 },
  askButton: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: 14, backgroundColor: colors.primaryTeal, alignItems: 'center', justifyContent: 'center' },
  guideLink: { alignSelf: 'flex-start' },
  confirmationCard: { minHeight: 290, alignItems: 'center', justifyContent: 'center', gap: spacing.md, borderRadius: 28 },
  confirmationHalo: { width: 84, height: 84, borderRadius: 42, backgroundColor: '#FFF0CA', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  confirmationHaloInformativo: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#FDE68A' },
  alertEmoji: { fontSize: 40, color: colors.primaryTeal, fontWeight: '700' },
  confirmationTitle: { fontSize: 28, lineHeight: 34 },
  confirmationTitleInformativo: { color: '#B45309' },
  followUp: { gap: spacing.md, marginTop: spacing.sm },
});
