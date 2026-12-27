import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { TramaOndas } from '../atoms/TramaOndas.jsx';

/**
 * Fondo de las pantallas de acceso de Figma (02 · Iniciar sesión, 03, 04, 05):
 * degradado diagonal menta → gris claro → crema, dos brillos radiales y la trama de ondas
 * arriba a la derecha. Va detrás de todo el contenido (AuthOnboardingTemplate prop `fondo`).
 * @param {{conTrama?: boolean}} props
 */
export const FondoAcceso = ({ conTrama = true }) => (
  <View style={StyleSheet.absoluteFill} pointerEvents="none">
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 390 844">
      <Defs>
        <LinearGradient id="fondoAccesoLineal" x1="0" y1="0.3" x2="1" y2="0.7">
          <Stop offset="0" stopColor="#ECFDF5" />
          <Stop offset="0.379" stopColor="#F8FAFC" />
          <Stop offset="0.758" stopColor="#FEF3C7" />
        </LinearGradient>
        <RadialGradient id="fondoAccesoMenta" cx="0" cy="0.23" rx="0.3" ry="0.42" fx="0" fy="0.23">
          <Stop offset="0" stopColor="#ECFDF5" stopOpacity="0.72" />
          <Stop offset="1" stopColor="#ECFDF5" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="fondoAccesoCrema" cx="0.25" cy="0" rx="0.28" ry="0.45" fx="0.25" fy="0">
          <Stop offset="0" stopColor="#FEF3C7" stopOpacity="0.52" />
          <Stop offset="1" stopColor="#FEF3C7" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="390" height="844" fill="url(#fondoAccesoLineal)" />
      <Rect x="0" y="0" width="390" height="844" fill="url(#fondoAccesoMenta)" />
      <Rect x="0" y="0" width="390" height="844" fill="url(#fondoAccesoCrema)" />
    </Svg>
    {conTrama ? (
      <View style={styles.trama}>
        <TramaOndas />
      </View>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  trama: {
    position: 'absolute',
    top: 46,
    right: 17,
  },
});
