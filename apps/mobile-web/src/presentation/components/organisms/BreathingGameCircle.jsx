import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { DURACION_MS, FASE } from '../../hooks/useRespiracionGuiada.js';
import { TituloFigma } from '../atoms/TituloFigma.jsx';
import { TituloKawsay } from '../atoms/TituloKawsay.jsx';
import { TextoFigma } from '../molecules/AccesoUI.jsx';

const LADO = 260;
const CENTRO = LADO / 2;
const RADIO = 60;
/** Tamaño del círculo en cada marco de Figma, respecto al de "Respira". */
const ESCALA = { [FASE.INICIO]: 1, [FASE.INHALA]: 64 / RADIO, [FASE.EXHALA]: 48.5 / RADIO, [FASE.COMPLETADA]: 43.5 / RADIO };
const TEXTO = {
    [FASE.INICIO]: ['Respira', 'A tu ritmo'],
    [FASE.INHALA]: ['Inhala', '4 segundos'],
    [FASE.EXHALA]: ['Exhala', '6 segundos'],
    [FASE.COMPLETADA]: ['Rutina\ncompletada', null],
};
const ANILLOS = [0.45, 0.4, 0.32, 0.3, 0.22, 0.2, 0.14];

/** Círculo de respiración de Figma: crece 4 s al inhalar, se recoge 6 s al exhalar y queda dorado al terminar. */
export const BreathingGameCircle = ({ fase }) => {
    const escala = useRef(new Animated.Value(ESCALA[FASE.INICIO])).current;
    const completada = fase === FASE.COMPLETADA;
    useEffect(() => {
        const animacion = Animated.timing(escala, {
            toValue: ESCALA[fase],
            duration: DURACION_MS[fase] ?? 400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
        });
        animacion.start();
        return () => animacion.stop();
    }, [fase, escala]);

    const [titulo, detalle] = TEXTO[fase];
    const Titulo = completada ? TituloFigma : TituloKawsay;
    return (
        <View style={styles.escenario} accessible accessibilityLiveRegion="polite" accessibilityLabel={[titulo.replace('\n', ' '), detalle].filter(Boolean).join('. ')}>
            <Animated.View style={[styles.circulo, { transform: [{ scale: escala }] }]}>
                <Svg width={LADO} height={LADO}>
                    <Defs>
                        <RadialGradient id="brilloCalma" cx="50%" cy="50%" r="50%">
                            <Stop offset="0.45" stopColor={completada ? '#F59E0B' : '#0F766E'} stopOpacity={completada ? 0.2 : 0.08} />
                            <Stop offset={completada ? '1' : '0.6'} stopColor={completada ? '#F59E0B' : '#0F766E'} stopOpacity="0" />
                        </RadialGradient>
                    </Defs>
                    <Circle cx={CENTRO} cy={CENTRO} r={CENTRO} fill="url(#brilloCalma)" />
                    <Circle cx={CENTRO} cy={CENTRO} r={RADIO - 1.5} fill="#A0E7CD" />
                    {ANILLOS.map((opacidad, i) => (
                        <Circle key={opacidad} cx={CENTRO} cy={CENTRO} r={RADIO + i * 8.3} stroke={i % 2 ? '#10B981' : '#0F766E'} strokeOpacity={opacidad} strokeWidth={1} fill="none" />
                    ))}
                </Svg>
            </Animated.View>
            <Titulo color="#163C36" align="center" style={completada ? styles.tituloFinal : styles.titulo}>{titulo}</Titulo>
            {detalle ? <TextoFigma talla={12} alto={16} fuerte color="#0F766E" align="center">{detalle}</TextoFigma> : null}
        </View>
    );
};

const styles = StyleSheet.create({
    escenario: { width: LADO, height: LADO, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
    circulo: { position: 'absolute', width: LADO, height: LADO },
    titulo: { fontSize: 28, lineHeight: 36, marginTop: 1 },
    tituloFinal: { fontSize: 16, lineHeight: 18, marginBottom: 10 },
});
