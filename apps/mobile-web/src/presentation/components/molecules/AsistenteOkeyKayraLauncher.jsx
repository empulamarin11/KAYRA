import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Vibration, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { useWakeWordOkeyKayra } from '../../hooks/useWakeWordOkeyKayra.js';
import { Typography } from '../atoms/Typography.jsx';

/**
 * Molécula lanzadora autocontenida inspirada en la píldora Okey KAYRA de A1/B1.
 * Soporta activación al toque en Web y Celular (con respuesta háptica breve en móvil)
 * y escucha continua en primer plano en navegadores compatibles con Web Speech API.
 */
export const AsistenteOkeyKayraLauncher = ({ role = 'Portadora', style }) => {
  const router = useRouter();
  const pathname = usePathname();
  const esCuidadora = role === 'Cuidadora' || role === 'caregiver';
  const route = esCuidadora ? '/(caregiver)/assistant' : '/(carrier)/assistant';
  const yaEnAsistente = typeof pathname === 'string' && pathname.includes('/assistant');

  const abrirAsistente = useCallback(() => {
    if (yaEnAsistente) return;
    if (Platform.OS !== 'web') {
      try {
        Vibration.vibrate(25);
      } catch {
        // Continúa la navegación si el dispositivo restringe la vibración.
      }
    }
    router.push(route);
  }, [yaEnAsistente, router, route]);

  const { isListening, mode } = useWakeWordOkeyKayra({
    onWakeWord: abrirAsistente,
    enabled: !yaEnAsistente,
  });

  const mostrarPulsoEscucha = mode === 'web-speech' && isListening === true;
  const pulseAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    if (!mostrarPulsoEscucha) {
      pulseAnim.setValue(0.35);
      return undefined;
    }
    const usarDriverNativo = Platform.OS !== 'web';
    const animacion = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 950,
          useNativeDriver: usarDriverNativo,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.25,
          duration: 950,
          useNativeDriver: usarDriverNativo,
        }),
      ]),
    );
    animacion.start();
    return () => {
      animacion.stop();
    };
  }, [mostrarPulsoEscucha, pulseAnim]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir asistente Okey KAYRA para ${role}`}
      onPress={abrirAsistente}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed, style]}
    >
      <View style={styles.wave} aria-hidden={true}>
        <View style={[styles.bar, styles.barShort]} />
        <View style={[styles.bar, styles.barTall]} />
        <View style={[styles.bar, styles.barMedium]} />
      </View>
      <Typography variant="caption" color={colors.primaryTeal}>
        🎙️ Okey KAYRA
      </Typography>
      {mostrarPulsoEscucha ? (
        <View
          style={styles.listeningBadge}
          accessibilityElementsHidden={true}
          importantForAccessibility="no-hide-descendants"
          aria-hidden={true}
        >
          <Animated.View style={[styles.listeningHalo, { opacity: pulseAnim }]} />
          <View style={styles.listeningDot} />
        </View>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pill: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: '#CDEDE1',
    borderColor: '#B6DDD0',
    borderWidth: 1,
    borderRadius: radii.pill,
    shadowColor: '#0B2926',
    shadowOpacity: 0.13,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 9,
    elevation: 5,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  wave: { height: 22, flexDirection: 'row', alignItems: 'center', gap: 2 },
  bar: { width: 3, borderRadius: 3, backgroundColor: colors.primaryTeal },
  barShort: { height: 9 },
  barTall: { height: 18 },
  barMedium: { height: 13 },
  listeningBadge: {
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  listeningHalo: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: radii.pill,
    backgroundColor: '#A7F3D0',
  },
  listeningDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.vitalEmerald,
  },
});
