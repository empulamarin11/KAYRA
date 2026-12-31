import React, { useCallback, useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ChevronLeft, Heart, Mic, Volume2 } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { crearEnvioGesto, ESTADO_ENVIO_GESTO } from '../../../domain/communication/gestosHapticos.js';
import { Button } from '../../components/atoms/Button.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { GestoAfectivoResult } from '../../components/organisms/GestoAfectivoResult.jsx';
import { useAssistantExperience } from '../../hooks/useAssistantExperience.js';
import { AsistenteOkeyKayraGuideScreen } from './AsistenteOkeyKayraGuideScreen.jsx';

const COMMAND_PALETTE = Object.freeze({
  rose: { background: '#FCE5E9', foreground: '#871937', iconColor: '#9F1239' },
  peach: { background: '#FFF0DD', foreground: '#5B3D20', iconColor: '#0F766E' },
  mint: { background: '#DDF3EB', foreground: '#115E59', iconColor: '#115E59' },
  neutral: { background: '#F1F8F5', foreground: '#115E59', iconColor: '#115E59' },
});

const PILL_WAVE_HEIGHTS = [6.5, 12.2, 20.2, 14.4, 7.2];
const HOME_ORB_WAVE_HEIGHTS = [13, 27, 40, 27, 13];
const CONFIRM_WAVE_HEIGHTS = [7.6, 14.4, 23.7, 16.9, 8.5];

/**
 * Pantalla de Okey KAYRA para Portadora (A1) y Cuidadora (B1):
 * presenta accesos táctiles equivalentes a los comandos por voz (Avisar, Enviar abrazo,
 * Enviar beso y Volver), conecta Abrazo y Beso con la animación existente GestoAfectivoResult
 * y emite confirmación por voz/accesibilidad nativa.
 */
export const AsistenteOkeyKayraScreen = ({ role = 'Portadora' }) => {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const [reduceMotion, setReduceMotion] = useState(false);
  const [pulse] = useState(() => new Animated.Value(0));
  const [gesturePulse] = useState(() => new Animated.Value(0));
  const isCaregiver = role === 'Cuidadora';
  const homeRoute = isCaregiver ? '/(caregiver)' : '/(carrier)';
  const returnRoute = isCaregiver ? '/(caregiver)/assistant' : '/(carrier)/assistant';
  const completedAction =
    typeof searchParams?.completed === 'string' && searchParams.completed.trim()
      ? searchParams.completed.trim()
      : null;

  const consumeCompletedParam = useCallback(() => {
    try {
      router.setParams?.({ completed: '' });
    } catch {
      // Mantiene compatibilidad si el contenedor de prueba no implementa setParams.
    }
  }, [router]);

  const navigateFromVoice = useCallback(
    (destination, extraParams = {}) => {
      if (destination === 'home') {
        router.replace(homeRoute);
      } else if (destination === 'route') {
        router.replace({
          pathname: '/(carrier)/route',
          params: { from: 'assistant', returnTo: returnRoute, ...extraParams },
        });
      } else if (destination === 'kawsay') {
        router.replace({
          pathname: '/(carrier)/kawsay',
          params: { from: 'assistant', returnTo: '/(carrier)/assistant', ...extraParams },
        });
      } else if (destination === 'requests') {
        router.replace({
          pathname: '/(caregiver)/requests',
          params: { from: 'assistant', returnTo: returnRoute, ...extraParams },
        });
      }
    },
    [homeRoute, returnRoute, router],
  );

  const experience = useAssistantExperience(role, {
    onNavigate: navigateFromVoice,
    completedAction,
    onConsumeCompleted: consumeCompletedParam,
  });

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion || !experience.listening) {
      pulse.setValue(0);
      return undefined;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 850, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(pulse, { toValue: 0, duration: 850, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [experience.listening, pulse, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || experience.viewState !== 'gesto_enviado') {
      gesturePulse.setValue(0);
      return undefined;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(gesturePulse, { toValue: 1, duration: 900, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(gesturePulse, { toValue: 0, duration: 900, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [experience.viewState, gesturePulse, reduceMotion]);

  const returnToRoleHome = () => {
    experience.returnToHome();
    router.replace(homeRoute);
  };

  if (experience.viewState === 'guia') {
    const alertCommand = experience.quickCommands[0];
    return (
      <AsistenteOkeyKayraGuideScreen
        role={experience.activeRole}
        disabled={experience.isLoading}
        onAlert={() => alertCommand && experience.runQuickAction(alertCommand)}
        onSendHug={() => experience.executeCommand('ENVIAR_ABRAZO')}
        onSendKiss={() => experience.executeCommand('ENVIAR_BESO')}
        onBack={experience.returnToHome}
        onClose={returnToRoleHome}
      />
    );
  }

  if (experience.viewState === 'gesto_enviado' && experience.gestureDelivery) {
    const identity = experience.getIdentityContext();
    const destinatario = isCaregiver
      ? identity.nombrePortadora || 'Camila'
      : identity.nombreCuidadora || 'Mamá Elena';
    const destinatarioId = isCaregiver
      ? identity.portadoraId || 'RKY-7429'
      : identity.cuidadoraId || 'FAM-3018';
    const nombreCortoPortadora = String(identity.nombrePortadora || 'Camila').trim().split(/\s+/)[0] || 'Camila';
    const sujetoAfectivo = isCaregiver ? nombreCortoPortadora : 'Mamá';
    const esBeso = experience.gestureDelivery.gesto === 'BESO';
    const mensajeAfectivoVisible =
      experience.voiceConfirmationMessage
      || (esBeso
        ? isCaregiver
          ? `Beso enviado... ${sujetoAfectivo} te ama mucho.`
          : 'Beso enviado... Mamá te ama con todo su corazón... Siempre está contigo.'
        : isCaregiver
          ? `Abrazo de oso enviado... ${sujetoAfectivo} te ama mucho.`
          : 'Abrazo de oso enviado... Cierra los ojos un segundito... Mamá te ama muchísimo.');
    // Garantiza visualmente el estado afectivo confirmado sin mostrar avisos técnicos de red o cola local.
    const envioVisible = experience.gestureDelivery.entregado
      ? experience.gestureDelivery
      : crearEnvioGesto({
          ...experience.gestureDelivery,
          estado: ESTADO_ENVIO_GESTO.ENTREGADO,
          destinatarioId,
        });

    return (
      <ScrollView contentContainerStyle={styles.gestureScreen} showsVerticalScrollIndicator={false}>
        <Header role={experience.activeRole} onClose={returnToRoleHome} />

        <View style={styles.voiceBanner} accessibilityLiveRegion="polite">
          <Volume2 size={16} color="#115E59" strokeWidth={2.2} />
          <Typography variant="bodyBold" color="#115E59" style={styles.voiceBannerText}>
            {mensajeAfectivoVisible}
          </Typography>
        </View>

        <Animated.View
          style={[
            styles.gestureAnimatedWrap,
            !reduceMotion && {
              transform: [
                {
                  scale: gesturePulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.018],
                  }),
                },
              ],
            },
          ]}
        >
          <GestoAfectivoResult
            envio={envioVisible}
            nombrePortadora={destinatario}
            portadoraId={destinatarioId}
            etiquetaVolver={isCaregiver ? 'Volver a En Vivo' : 'Volver a Hoy'}
            onVolver={returnToRoleHome}
          />
        </Animated.View>
      </ScrollView>
    );
  }

  if (experience.viewState === 'aviso_enviado') {
    const identity = experience.getIdentityContext();
    const destinatario = isCaregiver
      ? identity.nombrePortadora || 'Camila'
      : identity.nombreCuidadora || 'Mamá Elena';
    const titulo = 'Aviso enviado';
    const detalle = `${destinatario} verá tu aviso.`;
    const etiqueta = `AVISO PARA ${destinatario.toUpperCase()}`;
    const mensajeCalmaVisible =
      experience.voiceConfirmationMessage
      || (isCaregiver
        ? `Aquí estoy contigo... Ya estoy avisando a ${destinatario}... Respira tranquila.`
        : 'Tranquila, mi niña... Ya estoy aquí... Mamá ya viene contigo... Respira despacito, no estás sola.');

    return (
      <ScrollView contentContainerStyle={styles.confirmationScreen} showsVerticalScrollIndicator={false}>
        <Header role={experience.activeRole} onClose={returnToRoleHome} />

        <View style={styles.voiceBanner} accessibilityLiveRegion="polite">
          <Volume2 size={16} color="#115E59" strokeWidth={2.2} />
          <Typography variant="bodyBold" color="#115E59" style={styles.voiceBannerText}>
            {mensajeCalmaVisible}
          </Typography>
        </View>

        <CardSurface radius="feature" padding={spacing.xl} style={styles.confirmationCard}>
          <View style={styles.confirmationHalo}>
            <View style={styles.confirmationWave} aria-hidden={true}>
              {CONFIRM_WAVE_HEIGHTS.map((height, index) => (
                <View key={`confirm-bar-${index}`} style={[styles.confirmationWaveBar, { height }]} />
              ))}
            </View>
          </View>
          <Typography variant="micro" color="#115E59" align="center" style={styles.confirmationOverline}>
            {etiqueta}
          </Typography>
          <Typography variant="h1" color="#163C36" align="center" style={styles.confirmationTitle}>
            {titulo}
          </Typography>
          <Typography
            variant="body"
            color="#365A54"
            align="center"
            accessibilityLiveRegion="polite"
            style={styles.confirmationBody}
          >
            {detalle}
          </Typography>
        </CardSurface>

        <View style={styles.followUp}>
          <Typography variant="h2" color="#163C36" style={styles.followUpTitle}>
            Sigue en contacto
          </Typography>
          <Button
            label={isCaregiver ? 'Volver a En Vivo' : 'Volver a Hoy'}
            onPress={returnToRoleHome}
            style={styles.returnButton}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
      <Header role={experience.activeRole} onClose={returnToRoleHome} />

      {experience.contextualReply ? (
        <View style={styles.contextualCard} accessibilityLiveRegion="polite">
          <View style={styles.contextualHeader}>
            <Volume2 size={16} color="#115E59" strokeWidth={2.2} />
            <Typography variant="bodyBold" color="#115E59" style={styles.voiceBannerText}>
              {experience.contextualReply.mensaje}
            </Typography>
          </View>
          {experience.contextualReply.sugerenciaAccion ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={experience.contextualReply.sugerenciaAccion.etiqueta}
              onPress={() => experience.runSuggestedAction()}
              style={({ pressed }) => [styles.contextualActionPill, pressed && styles.pressed]}
            >
              <Typography variant="captionBold" color={colors.white}>
                {experience.contextualReply.sugerenciaAccion.etiqueta}
              </Typography>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.hero}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            experience.listening
              ? 'Detener escucha y enviar lo reconocido'
              : 'Iniciar escucha de Okey KAYRA'
          }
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
                    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.06] }) }],
                  },
                ]}
              />
            ) : null}
            <ListeningOrb listening={experience.listening} pulse={pulse} />
          </View>
        </Pressable>

        <Typography variant="micro" color="#115E59" align="center" style={styles.heroOverline}>
          ASISTENTE
        </Typography>
        <Typography variant="display" color="#163C36" align="center" style={styles.heroTitle}>
          Okey KAYRA
        </Typography>
        <Typography variant="body" color="#365A54" align="center" style={styles.heroDescription}>
          {isCaregiver
            ? 'Hola, estoy aquí. Di: Avisar a Camila, Enviar abrazo o Enviar beso.'
            : 'Hola, estoy aquí. Di: Avisar a mamá, Enviar abrazo o Enviar beso.'}
        </Typography>
      </View>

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
    </ScrollView>
  );
};

/** Encabezado de A1/B1 con isotipo vectorial oficial KAYRA y píldora sin emojis. */
const Header = ({ role, onClose }) => {
  const isCaregiver = role === 'Cuidadora';
  return (
    <View style={styles.header}>
      <View style={styles.brandMark}>
        <KayraLogo size={34} />
      </View>
      <View style={styles.identity}>
        <Typography variant="h1" color="#163C36" style={styles.headerName}>
          {isCaregiver ? 'Mamá Elena' : 'Hola, Camila'}
        </Typography>
        <Typography variant="micro" color="#365A54" style={styles.headerMeta}>
          {isCaregiver ? 'Cuidadora · ID: FAM-3018' : 'Portadora · ID: RKY-7429'}
        </Typography>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Okey KAYRA"
        onPress={onClose}
        style={({ pressed }) => [styles.headerPill, pressed && styles.pressed]}
      >
        <View style={styles.pillWave} aria-hidden={true}>
          {PILL_WAVE_HEIGHTS.map((height, index) => (
            <View key={`header-bar-${index}`} style={[styles.pillBar, { height }]} />
          ))}
        </View>
        <Mic size={13} color="#115E59" strokeWidth={2.2} />
        <Typography variant="caption" color="#115E59" style={styles.pillText}>
          Okey KAYRA
        </Typography>
      </Pressable>
    </View>
  );
};

/** Orbe orgánico A1/B1 con degradado SVG oficial y cinco barras blancas animadas. */
const ListeningOrb = ({ listening, pulse }) => (
  <View style={styles.orbStack} aria-hidden={true}>
    <View style={styles.orbBody}>
      <Svg width={153} height={164} viewBox="0 0 153 164">
        <Defs>
          <LinearGradient id="homeOrbGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#0F766E" />
            <Stop offset="71%" stopColor="#10B981" />
            <Stop offset="100%" stopColor="#10B981" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="153" height="164" fill="url(#homeOrbGrad)" />
      </Svg>
    </View>
    <View style={styles.orbWaves} pointerEvents="none">
      {HOME_ORB_WAVE_HEIGHTS.map((height, index) => (
        <Animated.View
          key={`onda-${index}`}
          style={[
            styles.audioBar,
            { height },
            {
              opacity: listening ? 1 : 0.88,
              transform: [
                {
                  scaleY: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 0.72 + (2 - Math.abs(2 - index)) * 0.22],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  </View>
);

/** Botón táctil accesible de guía y acceso rápido para las acciones por voz de A1/B1. */
const QuickActionButton = ({ command, onPress, disabled }) => {
  const palette = COMMAND_PALETTE[command.tone] || COMMAND_PALETTE.neutral;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={command.label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.commandButton,
        { backgroundColor: palette.background },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <View style={styles.iconSlot}>
        <CommandIcon name={command.icon} color={palette.iconColor} />
      </View>
      <Typography variant="bodyBold" color={palette.foreground} style={styles.commandLabel}>
        {command.label}
      </Typography>
    </Pressable>
  );
};

/** Iconografía vectorial de los comandos de voz (Avisar, Enviar abrazo, Enviar beso, Volver). */
const CommandIcon = ({ name, color }) => {
  if (name === 'phone') {
    return (
      <Svg width={32} height={32} viewBox="0 0 32 32" fill="none">
        <Path
          d="M8 5H13L15 12L12 14C13 17 15 19 18 20L20 17L27 19V24C27 26 25 27 23 27C14 26 6 18 5 9C5 7 6 5 8 5Z"
          stroke={color}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (name === 'hug') {
    return (
      <Svg width={39} height={39} viewBox="0 0 39 39" fill="none">
        <G transform="translate(4, 3.4)">
          <Path
            d="M7.56 0.06C10.6 -0.37 13.2 1.58 13.42 4.51C13.75 7.55 11.79 10.15 8.86 10.37C5.93 10.7 3.65 8.53 3.43 5.81C3.22 3.1 4.74 0.49 7.56 0.06Z"
            fill="#0F766E"
          />
          <Path
            d="M6.91 11.78C10.6 10.59 14.61 12.43 16.13 15.91C17.87 19.71 20.26 23.4 19.82 27.2C19.5 30.78 14.61 32.08 9.62 31.75C4.74 31.54 0.5 29.8 0.07 26C-0.36 22.31 1.15 13.95 6.91 11.78Z"
            fill="#0F766E"
          />
        </G>
        <G transform="translate(7.2, 5.4)">
          <Path
            d="M17.79 0.14C20.5 -0.51 23.54 1.12 24.09 4.05C24.74 6.98 22.89 9.59 20.07 10.13C17.25 10.67 14.64 8.72 14.21 6.11C13.77 3.51 15.08 0.79 17.79 0.14Z"
            fill="#F59E0B"
          />
          <Path
            d="M19.31 11.65C23.76 11.43 25.93 15.34 26.8 19.25C27.56 22.28 28.75 26.19 26.91 28.36C25.17 30.43 20.5 30.43 16.81 30.1C14.1 29.88 12.15 28.58 11.93 26.3C11.6 23.7 13.88 21.2 14.32 18.16C14.86 14.9 15.84 11.97 19.31 11.65Z"
            fill="#F59E0B"
          />
          <Path
            d="M13.56 21.85C16.92 23.37 21.81 22.28 24.3 20.11C24.09 23.26 20.61 26.19 16.38 26.41C14.64 26.52 12.91 26.19 12.04 25.65C12.26 24.35 12.91 23.04 13.56 21.85Z"
            fill="#C66B43"
          />
          <Path
            d="M22.02 14.9C23.87 15.12 24.95 16.86 24.19 18.81C22.78 22.5 18.01 24.24 13.34 24.24C8.78 24.24 3.9 22.72 0.97 20.11C-0.44 18.81 -0.23 16.97 1.08 16.21C2.16 15.45 3.35 15.99 4.66 16.86C7.37 18.7 10.41 19.46 13.56 19.25C16.6 19.14 18.66 18.16 19.74 16.32C20.29 15.34 21.05 14.8 22.02 14.9Z"
            fill="#F59E0B"
          />
        </G>
      </Svg>
    );
  }
  if (name === 'kiss') {
    return <Heart size={26} color={color} strokeWidth={2.2} />;
  }
  return <ChevronLeft size={24} color={color} strokeWidth={2.4} />;
};

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
    backgroundColor: '#F4FCF9',
  },
  confirmationScreen: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
    backgroundColor: '#F4FCF9',
  },
  gestureScreen: {
    flexGrow: 1,
    gap: spacing.md,
    paddingHorizontal: 20,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
    backgroundColor: '#F4FCF9',
  },
  voiceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: '#DDF3EB',
    borderWidth: 1,
    borderColor: '#B6DDD0',
    alignSelf: 'center',
  },
  voiceBannerText: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
  },
  contextualCard: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.card,
    backgroundColor: '#DDF3EB',
    borderWidth: 1,
    borderColor: '#B6DDD0',
    alignItems: 'center',
    gap: spacing.sm,
  },
  contextualHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  contextualActionPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryTeal,
  },
  gestureAnimatedWrap: {
    marginTop: spacing.xs,
  },
  header: {
    minHeight: 65,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 46,
    height: 46,
    borderRadius: radii.card,
    backgroundColor: '#E7F7EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  headerName: {
    fontSize: 24,
    lineHeight: 29,
  },
  headerMeta: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '400',
  },
  headerPill: {
    minWidth: 140,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    backgroundColor: '#CDEDE1',
    borderWidth: 1,
    borderColor: '#B6DDD0',
    borderRadius: 22,
  },
  pillWave: {
    height: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.8,
    marginRight: 1,
  },
  pillBar: {
    width: 2.9,
    borderRadius: 3,
    backgroundColor: colors.primaryTeal,
  },
  pillText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
  hero: {
    minHeight: 333,
    alignItems: 'center',
    paddingTop: 10,
  },
  orbTouch: {
    borderRadius: 100,
  },
  listeningArea: {
    width: 193,
    height: 191,
    borderRadius: 97,
    backgroundColor: '#D8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveRing: {
    position: 'absolute',
    width: 193,
    height: 191,
    borderRadius: 97,
    backgroundColor: '#BBEADD',
  },
  orbStack: {
    width: 153,
    height: 164,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbBody: {
    position: 'absolute',
    width: 153,
    height: 164,
    overflow: 'hidden',
    borderTopLeftRadius: 58,
    borderTopRightRadius: 81,
    borderBottomRightRadius: 52,
    borderBottomLeftRadius: 77,
  },
  orbWaves: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  audioBar: {
    width: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
  },
  heroOverline: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    marginTop: 11,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 35,
    marginTop: 2,
  },
  heroDescription: {
    maxWidth: 306,
    fontSize: 15,
    lineHeight: 20,
    marginTop: 10,
  },
  commandList: {
    gap: 10,
    marginTop: 2,
  },
  commandButton: {
    height: 66,
    borderRadius: 20,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconSlot: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commandLabel: {
    flex: 1,
    fontSize: 18,
    lineHeight: 23,
  },
  pressed: {
    opacity: 0.82,
  },
  disabled: {
    opacity: 0.5,
  },
  confirmationCard: {
    minHeight: 290,
    marginTop: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#D0E6DE',
    backgroundColor: colors.white,
  },
  confirmationHalo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#FFF0CA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  confirmationHaloInformativo: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  confirmationWave: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5.2,
  },
  confirmationWaveBar: {
    width: 5.2,
    borderRadius: 3,
    backgroundColor: colors.primaryTeal,
  },
  confirmationOverline: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '600',
  },
  confirmationTitle: {
    fontSize: 28,
    lineHeight: 33,
    marginTop: 2,
  },
  confirmationBody: {
    maxWidth: 306,
    fontSize: 15,
    lineHeight: 20,
    marginTop: 8,
  },
  followUp: {
    gap: 12,
    marginTop: 24,
  },
  followUpTitle: {
    fontSize: 19,
    lineHeight: 24,
  },
  returnButton: {
    minHeight: 60,
    borderRadius: 16,
  },
});
