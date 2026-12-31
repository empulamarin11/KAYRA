import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

const ONDA = 'M0 29.6C6.7 27.1 13.3 24.9 20 22.7C26.7 20.5 33.3 18.5 40 16.6C46.7 14.7 53.3 12.8 60 11.1C66.7 9.4 73.3 7.9 80 6.5C86.7 5.1 93.3 3.9 100 3.0C106.7 2.1 113.3 1.3 120 0.8C126.7 0.3 133.3 0.0 140 0.0C146.7 0.0 153.3 0.3 160 0.8C166.7 1.4 173.3 2.2 180 3.3C186.7 4.5 193.3 5.9 200 7.7C206.7 9.5 213.3 11.7 220 14.1C226.7 16.5 233.3 19.3 240 22.3C246.7 25.3 253.3 29.2 260 32.3C266.7 35.4 273.3 38.6 280 40.8C286.7 43.0 293.3 44.5 300 45.3C306.7 46.1 313.3 46.2 320 45.6C326.7 45.1 333.3 43.9 340 42.0C346.7 40.1 353.3 37.5 360 34.1C366.7 30.7 373.3 26.5 380 21.7C386.7 16.9 393.3 11.1 400 5.5';
const HOJA = 'M0 -1C0.85 -0.55 0.8 0.45 0.1 1C-0.75 0.45 -0.75 -0.5 0 -1Z';
/** Centro, medio largo, medio ancho y giro de cada hoja en el marco de 390 × 844. */
const HOJAS = [
    [332.5, 207, 24, 17, 92], [54, 229.5, 19, 14, 24], [330, 418, 21, 16, 75], [67, 502, 16, 11.5, 0],
    [364, 585.5, 18.5, 14, 70], [287, 610.5, 15, 11.5, 17], [40, 675, 20, 15, -6],
];
/** Dos franjas de ondas iguales, separadas 18 entre línea y línea. */
const FRANJAS = [{ y: 34, lineas: 11 }, { y: 588.8, lineas: 11 }];

/** Fondo de Kawsay en Figma: ondas suaves, siete hojas y un pétalo grande. Es decorativo. */
export const FondoKawsay = () => {
    const id = useId().replace(/[^a-zA-Z0-9]/g, '');
    return (
        <View style={styles.fondo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Svg width={390} height={844} viewBox="0 0 390 844" fill="none" style={styles.dibujo}>
                <Defs>
                    <LinearGradient id={`hoja${id}`} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor="#0F766E" stopOpacity="0.17" />
                        <Stop offset="1" stopColor="#10B981" stopOpacity="0.09" />
                    </LinearGradient>
                    <RadialGradient id={`petalo${id}`} gradientUnits="userSpaceOnUse" cx="223" cy="460" r="125">
                        <Stop offset="0.25" stopColor="#0F766E" stopOpacity="0.14" />
                        <Stop offset="1" stopColor="#0F766E" stopOpacity="0" />
                    </RadialGradient>
                </Defs>
                {FRANJAS.map(({ y, lineas }) => Array.from({ length: lineas }, (_, i) => (
                    <Path key={`${y}-${i}`} d={ONDA} transform={`translate(0 ${y + i * 18})`} stroke={i % 2 ? '#10B981' : '#0F766E'} strokeOpacity={i % 2 ? 0.17 : 0.12} />
                )))}
                <Path d="M223 584A124 124 0 0 1 347 460A124 124 0 0 1 223 584Z" fill={`url(#petalo${id})`} />
                {HOJAS.map(([x, y, largo, ancho, giro]) => (
                    <G key={x} transform={`translate(${x} ${y}) rotate(${giro}) scale(${ancho} ${largo})`}>
                        <Path d={HOJA} fill={`url(#hoja${id})`} stroke="#0F766E" strokeOpacity={0.14} strokeWidth={1 / largo} />
                    </G>
                ))}
            </Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    fondo: { ...StyleSheet.absoluteFillObject, overflow: 'hidden', pointerEvents: 'none' },
    // Sin esto, el dibujo se encoge cuando la pantalla mide menos que el marco.
    dibujo: { flexShrink: 0 },
});
