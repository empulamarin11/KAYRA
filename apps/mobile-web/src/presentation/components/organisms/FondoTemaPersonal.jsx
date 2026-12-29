import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/** Degradado "Fondo personal" de cada tema en Figma (A4 y sus variantes). */
export const FONDOS_TEMA = Object.freeze({
  'Calma Andina': Object.freeze(['#F0FDF9', '#D9F5E9']),
  'Atardecer Cálido': Object.freeze(['#FFF7ED', '#FCE6DE']),
  'Bosque Sereno': Object.freeze(['#F2F8F3', '#E2EFE4']),
  'Cielo Estelar': Object.freeze(['#EFF6FF', '#DEE9F9']),
});

/**
 * Capa de fondo con el degradado del tema elegido. Va detrás del contenido (position absolute).
 * @param {{tema: string, estilo?: object}} props
 */
export const FondoTemaPersonal = ({ tema, estilo }) => {
  const [claro, fuerte] = FONDOS_TEMA[tema] ?? FONDOS_TEMA['Calma Andina'];
  return (
    <Svg style={[StyleSheet.absoluteFill, estilo]} preserveAspectRatio="none" viewBox="0 0 100 100" pointerEvents="none">
      <Defs>
        <LinearGradient id="fondoTemaPersonal" x1="0" y1="0.25" x2="1" y2="0.75">
          <Stop offset="0" stopColor={claro} />
          <Stop offset="0.325" stopColor={claro} />
          <Stop offset="0.707" stopColor={fuerte} />
          <Stop offset="1" stopColor={fuerte} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill="url(#fondoTemaPersonal)" />
    </Svg>
  );
};
