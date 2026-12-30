import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { WelcomeCarousel } from '../../components/organisms/WelcomeCarousel.jsx';
import { AuthOnboardingTemplate } from '../../components/templates/AuthOnboardingTemplate.jsx';

/**
 * Espera antes de volver a medir los textos. En Android, la primera pantalla que abre la app
 * se mide antes de que las fuentes Inter y Plus Jakarta estén listas para el medidor de textos,
 * y se corta la última palabra. Volver a montar el contenido un instante después lo corrige.
 */
const ESPERA_REMEDICION_MS = 250;

/** Colores exactos de Figma (01 · Bienvenida KAYRA). */
const FIGMA = Object.freeze({
  textoFuerte: '#163C36',
  textoSuave: '#405C53',
  haloExterior: '#D8F4E6',
  haloInterior: '#F4FCF7',
  degradadoInicio: '#0F766E',
  degradadoFin: '#115E59',
  botonSecundario: '#E5F2ED',
});

const FONDO_AMANECER = require('../../../../assets/onboarding/atmosfera-amanecer.png');

/** Botón principal con degradado verde, alto 60 y radio 16 como en Figma. */
const BotonPrincipal = ({ etiqueta, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} style={({ pressed }) => [styles.botonPrincipal, pressed && styles.presionado]}>
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="degradadoComenzar" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={FIGMA.degradadoInicio} />
          <Stop offset="1" stopColor={FIGMA.degradadoFin} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill="url(#degradadoComenzar)" />
    </Svg>
    <Typography variant="bodyBold" color={colors.white} align="center" style={styles.textoBoton}>{etiqueta}</Typography>
  </Pressable>
);

/** Botón secundario verde claro, alto 52 y radio 24 como en Figma. */
const BotonSecundario = ({ etiqueta, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} style={({ pressed }) => [styles.botonSecundario, pressed && styles.presionado]}>
    <Typography variant="bodyBold" color={FIGMA.textoFuerte} align="center" style={styles.textoBoton}>{etiqueta}</Typography>
  </Pressable>
);

/**
 * Pantallas Figma 01 · Bienvenida KAYRA, 01B · Sendero seguro y 01C · Tu bienestar.
 * Un solo carrusel muestra las tres tarjetas; los botones llevan al registro (03) o al login (02).
 */
export const WelcomeScreen = () => {
  const router = useRouter();
  const [medicion, setMedicion] = useState(0);

  useEffect(() => {
    const temporizador = setTimeout(() => setMedicion(1), ESPERA_REMEDICION_MS);
    return () => clearTimeout(temporizador);
  }, []);

  return (
    <AuthOnboardingTemplate fondo={FONDO_AMANECER} centrado={false}>
      <View key={`encabezado-${medicion}`} style={styles.encabezado}>
        <View style={styles.marca}>
          <View style={styles.haloExterior}>
            <View style={styles.haloInterior}>
              <KayraLogo size={28} />
            </View>
          </View>
          <View>
            <Typography variant="h1" color={FIGMA.textoFuerte} style={styles.nombreMarca}>KAYRA</Typography>
            <Typography variant="caption" color={FIGMA.textoSuave} style={styles.firma}>Cuidado en familia</Typography>
          </View>
        </View>
        <Typography variant="display" color={FIGMA.textoFuerte} style={styles.titulo}>Bienvenida</Typography>
      </View>

      <WelcomeCarousel key={`carrusel-${medicion}`} />

      <View key={`acciones-${medicion}`} style={styles.acciones}>
        <BotonPrincipal etiqueta="Comenzar ahora" onPress={() => router.push('/(auth)/register')} />
        <BotonSecundario etiqueta="Ya tengo cuenta · Iniciar sesión" onPress={() => router.push('/(auth)/login')} />
      </View>
    </AuthOnboardingTemplate>
  );
};

const styles = StyleSheet.create({
  encabezado: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  marca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  haloExterior: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: FIGMA.haloExterior,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloInterior: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    backgroundColor: FIGMA.haloInterior,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nombreMarca: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
  },
  firma: {
    fontSize: 13,
    lineHeight: 17,
  },
  titulo: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '700',
  },
  acciones: {
    gap: spacing.xs,
  },
  botonPrincipal: {
    height: 60,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#115E59',
    shadowOpacity: 0.24,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  botonSecundario: {
    height: 52,
    borderRadius: 24,
    backgroundColor: FIGMA.botonSecundario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBoton: {
    fontSize: 16,
    lineHeight: 22,
  },
  presionado: {
    opacity: 0.88,
  },
});
