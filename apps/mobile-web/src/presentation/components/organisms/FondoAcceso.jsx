import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { TramaOndas } from '../atoms/TramaOndas.jsx';

const COLORES_ACCESO = ['#ECFDF5', '#F8FAFC', '#FEF3C7'];

/**
 * Fondo de las pantallas de acceso de Figma (02 · Iniciar sesión, 03, 04, 05):
 * degradado diagonal menta → gris claro → crema y la trama de ondas arriba a la derecha.
 * Las posiciones se midieron sobre el marco de 390 × 844. Va detrás de todo el contenido.
 * @param {{conTrama?: boolean, colores?: string[], id?: string}} props
 *   colores: inicio, centro y fin. id: único por pantalla.
 */
export const FondoAcceso = ({ conTrama = true, colores = COLORES_ACCESO, id = 'fondoAccesoLineal' }) => (
  <View style={[StyleSheet.absoluteFill, styles.sinToques]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 390 844">
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1="5.4" y1="2.6" x2="487.5" y2="231.6">
          <Stop offset="0" stopColor={colores[0]} />
          <Stop offset="0.4943" stopColor={colores[1]} />
          <Stop offset="1" stopColor={colores[2]} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="390" height="844" fill={`url(#${id})`} />
    </Svg>
    {conTrama ? (
      <View style={styles.trama}>
        <TramaOndas />
      </View>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  sinToques: { pointerEvents: 'none' },
  trama: {
    position: 'absolute',
    top: 44,
    right: 17,
  },
});
