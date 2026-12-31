import React from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getViewportFormat } from '../../../infrastructure/theme/tokens.js';

const ANCHO_FIGMA = 390;
const ESCALA_MINIMA = 0.88;
const ESCALA_MAXIMA = 1.25;
// Barra de estado e indicador inferior del marco de Figma. El navegador no los tiene: se reserva el mismo espacio.
const BORDES_FIGMA = Object.freeze({ top: 44, bottom: 34 });

/** Cuánto crece o se reduce el marco de Figma en este teléfono. En tablet y escritorio es 1. */
export const useEscalaFigma = () => {
    const { width } = useWindowDimensions();
    if (getViewportFormat(width) !== '9:16') return 1;
    return Math.min(ESCALA_MAXIMA, Math.max(ESCALA_MINIMA, width / ANCHO_FIGMA));
};

/** Bordes seguros en medidas de Figma, para lo que se dibuja dentro de MarcoFigma. */
export const useBordesFigma = () => {
    const { width } = useWindowDimensions();
    const escala = useEscalaFigma();
    const bordes = useSafeAreaInsets();
    const enNavegador = Platform.OS === 'web' && getViewportFormat(width) === '9:16';
    const medir = (lado) => (enNavegador && !bordes[lado] ? BORDES_FIGMA[lado] : bordes[lado] / escala);
    return { top: medir('top'), bottom: medir('bottom') };
};

/**
 * Marco de 390 de ancho, como los de Figma. Lo de adentro usa las medidas del diseño y se amplía
 * o reduce completo según el teléfono, para que conserve las mismas proporciones.
 */
export const MarcoFigma = ({ children }) => {
    const escala = useEscalaFigma();
    const medida = `${100 / escala}%`;
    return (
        <View style={styles.ventana}>
            <View style={[styles.marco, { width: medida, height: medida, transform: [{ scale: escala }] }]}>{children}</View>
        </View>
    );
};

const styles = StyleSheet.create({
    ventana: { flex: 1, overflow: 'hidden' },
    marco: { position: 'absolute', left: 0, top: 0, transformOrigin: 'top left' },
});
