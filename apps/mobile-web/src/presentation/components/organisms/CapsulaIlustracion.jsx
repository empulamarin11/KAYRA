import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/**
 * "Ilustración de cápsula IoT" de Figma (04 / 04B): la pulsera KAYRA con su línea de pulso.
 * Dibujada con SVG para que se vea nítida. Si `vibrando` es true, la cápsula tiembla un momento.
 * @param {{ancho: number, vibrando?: boolean}} props
 */
export const CapsulaIlustracion = ({ ancho, vibrando = false }) => {
  const alto = Math.round((ancho * 144) / 306);
  const sacudida = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!vibrando) return undefined;
    const animacion = Animated.loop(
      Animated.sequence([
        Animated.timing(sacudida, { toValue: 1, duration: 60, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(sacudida, { toValue: -1, duration: 60, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(sacudida, { toValue: 0, duration: 60, easing: Easing.linear, useNativeDriver: true }),
      ]),
      { iterations: 6 },
    );
    animacion.start();
    return () => animacion.stop();
  }, [vibrando, sacudida]);

  const desplazamiento = sacudida.interpolate({ inputRange: [-1, 1], outputRange: [-3, 3] });

  return (
    <View style={[styles.marco, { width: ancho, height: alto }]} accessibilityRole="image" accessibilityLabel="Pulsera KAYRA">
      <Svg width={ancho} height={alto} viewBox="0 0 306 144" style={StyleSheet.absoluteFill}>
        <Rect x="0" y="0" width="306" height="144" rx="18" fill="#E7F7EF" />
        <Circle cx="153" cy="72" r="58" fill="#CDEEE1" />
        <Circle cx="153" cy="72" r="45" fill="#E0F6EA" stroke="#A0D9C7" strokeWidth="1" />
        <Line x1="26" y1="73" x2="280" y2="73" stroke="#A0D9C7" strokeWidth="1" strokeDasharray="3 6" strokeDashoffset="1.5" />
        <Line x1="153" y1="14" x2="153" y2="130" stroke="#A0D9C7" strokeWidth="1" strokeDasharray="3 6" strokeDashoffset="1.5" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: desplazamiento }] }]}>
        <Svg width={ancho} height={alto} viewBox="0 0 306 144">
          <Defs>
            <LinearGradient id="cajaCapsula" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#1A8274" />
              <Stop offset="1" stopColor="#062A28" />
            </LinearGradient>
          </Defs>
          <G transform="rotate(-12 153 72)">
            <Rect x="76" y="53" width="154" height="42" rx="21" fill="#41A18C" />
            <Rect x="104" y="42" width="98" height="60" rx="26" fill="url(#cajaCapsula)" stroke="#45AE93" strokeWidth="2" />
            <Rect x="110.75" y="49" width="84.5" height="46" rx="20" fill="#0A3D38" />
          </G>
          <Path d="M124.5 78L137.5 75.3L140.2 64.3L151.5 83.5L154.7 70.7L160.2 72.5L179 68.5" stroke="#7AF2C0" strokeWidth="2" fill="none" strokeLinecap="round" />
          <Circle cx="179.8" cy="54" r="2" fill="#A7F3D0" />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  marco: {
    borderRadius: 18,
    overflow: 'hidden',
  },
});
