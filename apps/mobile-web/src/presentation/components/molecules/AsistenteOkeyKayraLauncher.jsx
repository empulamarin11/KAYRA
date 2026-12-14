import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../atoms/Typography.jsx';

/**
 * Molécula lanzadora autocontenida inspirada en la píldora Okey KAYRA de A1/B1.
 * Recibe el rol activo de la plantilla y dispara navegación Expo Router a su pantalla
 * correspondiente; no consulta estado global ni depende del caso de uso del asistente.
 */
export const AsistenteOkeyKayraLauncher = ({ role = 'Portadora', style }) => {
  const router = useRouter();
  const route = role === 'Cuidadora' ? '/(caregiver)/assistant' : '/(carrier)/assistant';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir asistente Okey KAYRA para ${role}`}
      onPress={() => router.push(route)}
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
});
