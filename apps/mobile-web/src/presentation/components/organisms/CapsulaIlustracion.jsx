import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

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
        <Rect x="0" y="0" width="306" height="144" rx="18" fill="#E6F5EE" />
        <Line x1="24" y1="72" x2="282" y2="72" stroke="#9FD3BF" strokeWidth="1.5" strokeDasharray="2 6" />
        <Circle cx="153" cy="72" r="58" fill="#D6EFE3" stroke="#C3E6D6" strokeWidth="1.5" />
        <Line x1="153" y1="10" x2="153" y2="22" stroke="#B6DFCC" strokeWidth="1.5" />
        <Line x1="153" y1="122" x2="153" y2="134" stroke="#B6DFCC" strokeWidth="1.5" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: desplazamiento }] }]}>
        <Svg width={ancho} height={alto} viewBox="0 0 306 144">
          <Rect x="83" y="49" width="140" height="46" rx="23" fill="#3E9F86" />
          <Rect x="104" y="36" width="98" height="72" rx="24" fill="#0F4A40" stroke="#1B6A5B" strokeWidth="3" />
          <Path d="M 122 74 L 138 74 L 145 62 L 152 86 L 159 70 L 166 74 L 182 74" stroke="#5EE6B3" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="182" cy="52" r="3" fill="#C8F4E2" />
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
