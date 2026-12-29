import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ChevronLeft, Mic } from 'lucide-react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';

const GUIDE_BUTTON_PALETTE = Object.freeze({
  rose: { background: '#FCE5E9', foreground: '#871937', iconColor: '#9F1239' },
  peach: { background: '#FFF0DD', foreground: '#5B3D20', iconColor: '#0F766E' },
  mint: { background: '#DDF3EB', foreground: '#115E59', iconColor: '#115E59' },
  neutral: { background: '#F1F8F5', foreground: '#115E59', iconColor: '#115E59' },
});

const PILL_WAVE_HEIGHTS = [6.5, 12.2, 20.2, 14.4, 7.2];
const GUIDE_ORB_WAVE_HEIGHTS = [21, 38, 56, 30, 16];

/**
 * Pantalla fiel a los marcos A1 · Asistente Okey KAYRA · Guía (#29:212)
 * y B1 · Asistente Okey KAYRA · Guía (#29:420).
 * Mantiene conectadas las acciones reales del hook (avisar, enviar abrazo, repetir guía y volver).
 */
export const AsistenteOkeyKayraGuideScreen = ({
  role = 'Portadora',
  disabled = false,
  onAlert,
  onSendHug,
  onRepeat,
  onBack,
  onClose,
}) => {
  const isCaregiver = role === 'Cuidadora';
  const title = isCaregiver ? 'Estás en En Vivo' : 'Estás en Hoy';
  const description = isCaregiver
    ? 'Mira la ruta de Camila, lee sus mensajes o envíale un abrazo.'
    : 'Cuenta cómo te sientes, manda un mensaje o avisa a mamá.';

  const actions = [
    {
      id: 'alert',
      label: isCaregiver ? 'Avisar a Camila' : 'Avisar a mamá',
      tone: 'rose',
      icon: 'phone',
      onPress: onAlert,
    },
    {
      id: 'hug',
      label: 'Enviar abrazo',
      tone: 'peach',
      icon: 'hug',
      onPress: onSendHug,
    },
    {
      id: 'repeat',
      label: 'Repetir guía',
      tone: 'mint',
      icon: 'speaker',
      onPress: onRepeat,
    },
    {
      id: 'back',
      label: 'Volver',
      tone: 'neutral',
      icon: 'back',
      onPress: onBack,
    },
  ];

  return (
    <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
      <GuideHeader role={role} onClose={onClose || onBack} />

      <View style={styles.hero}>
        <View style={styles.orbHalo} aria-hidden={true}>
          <View style={styles.orbShape}>
            <Svg width={176} height={154} viewBox="0 0 176 154">
              <Defs>
                <LinearGradient id="guideOrbGrad" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#0F766E" />
                  <Stop offset="71%" stopColor="#10B981" />
                  <Stop offset="100%" stopColor="#10B981" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="176" height="154" fill="url(#guideOrbGrad)" />
            </Svg>
          </View>
          <View style={styles.orbWaves}>
            {GUIDE_ORB_WAVE_HEIGHTS.map((height, index) => (
              <View key={`guide-bar-${index}`} style={[styles.orbBar, { height }]} />
            ))}
          </View>
        </View>

        <Typography variant="micro" color="#115E59" align="center" style={styles.overline}>
          GUÍA VISUAL
        </Typography>
        <Typography variant="display" color="#163C36" align="center" style={styles.title}>
          {title}
        </Typography>
        <Typography variant="body" color="#365A54" align="center" style={styles.description}>
          {description}
        </Typography>
      </View>

      <View style={styles.commandList}>
        {actions.map((item) => {
          const palette = GUIDE_BUTTON_PALETTE[item.tone];
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              disabled={disabled}
              onPress={item.onPress}
              style={({ pressed }) => [
                styles.commandButton,
                { backgroundColor: palette.background },
                pressed && styles.pressed,
                disabled && styles.disabled,
              ]}
            >
              <View style={styles.iconSlot}>
                <GuideCommandIcon name={item.icon} color={palette.iconColor} />
              </View>
              <Typography variant="bodyBold" color={palette.foreground} style={styles.commandLabel}>
                {item.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
};

const GuideHeader = ({ role, onClose }) => {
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
            <View key={`pill-bar-${index}`} style={[styles.pillBar, { height }]} />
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

const GuideCommandIcon = ({ name, color }) => {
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
  if (name === 'speaker') {
    return (
      <Svg width={32} height={32} viewBox="0 0 32 32" fill="none">
        <Path
          d="M5 12H10L17 6V26L10 20H5V12Z"
          stroke={color}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M22 12C22.98 13.1 23.53 14.52 23.53 16C23.53 17.48 22.98 18.9 22 20M25 9C26.83 10.87 27.86 13.38 27.86 16C27.86 18.62 26.83 21.13 25 23"
          stroke={color}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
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
  orbHalo: {
    width: 193,
    height: 191,
    borderRadius: 97,
    backgroundColor: '#BBEADD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbShape: {
    position: 'absolute',
    width: 176,
    height: 154,
    overflow: 'hidden',
    borderTopLeftRadius: 88,
    borderTopRightRadius: 57,
    borderBottomRightRadius: 74,
    borderBottomLeftRadius: 53,
  },
  orbWaves: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  orbBar: {
    width: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
  },
  overline: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    marginTop: 11,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    marginTop: 2,
  },
  description: {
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
});
