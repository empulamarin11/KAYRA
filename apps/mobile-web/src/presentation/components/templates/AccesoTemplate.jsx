import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';

const ANCHO_MAXIMO = 480;
const ONDAS = Array.from({ length: 16 }, (_, fila) => {
    const y = 4 + fila * 7;
    let trazo = `M0 ${y}`;
    for (let x = 0; x < 120; x += 12) {
        const alto = (x / 12 + fila) % 3 === 0 ? 4 : 2;
        trazo += ` q3 ${-alto} 6 0 t6 0`;
    }
    return trazo;
});

const COLORES_ACCESO = ['#ECFDF5', '#F8FAFC', '#FEF3C7'];

/**
 * Fondo de atmósfera de Figma: degradado en diagonal y ondas arriba a la derecha.
 * @param {{id?: string, colores?: string[]}} props id: único por pantalla. colores: inicio, centro y fin. Por defecto, los de los marcos 02 a 05.
 */
export const FondoAtmosfera = ({ id = 'atmosferaAcceso', colores = COLORES_ACCESO }) => (
    <View style={[StyleSheet.absoluteFill, styles.sinToques]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <Defs>
                <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor={colores[0]} />
                    <Stop offset="0.42" stopColor={colores[1]} />
                    <Stop offset="0.85" stopColor={colores[2]} />
                    <Stop offset="1" stopColor={colores[2]} />
                </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
        </Svg>
        <Svg width={120} height={116} viewBox="0 0 120 116" style={styles.ondas}>
            {ONDAS.map((trazo) => <Path key={trazo} d={trazo} fill="none" stroke="#405C53" strokeOpacity={0.13} strokeWidth={0.8} />)}
        </Svg>
    </View>
);

/**
 * Plantilla de iniciar sesión y registro (Figma 02 a 05).
 * @param {{children: React.ReactNode, pie?: React.ReactNode}} props pie: acción principal, fija en la parte inferior.
 */
export const AccesoTemplate = ({ children, pie }) => (
    <SafeAreaView style={styles.raiz}>
        <FondoAtmosfera />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
            <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <View style={styles.columna}>{children}</View>
            </ScrollView>
            {pie ? <View style={styles.pie}><View style={styles.columna}>{pie}</View></View> : null}
        </KeyboardAvoidingView>
    </SafeAreaView>
);

const styles = StyleSheet.create({
    raiz: { flex: 1, backgroundColor: colors.canvasBg },
    flex: { flex: 1 },
    sinToques: { pointerEvents: 'none' },
    ondas: { position: 'absolute', top: 44, right: 16 },
    contenido: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 20, paddingTop: spacing.md, paddingBottom: spacing.xl },
    columna: { width: '100%', maxWidth: ANCHO_MAXIMO, gap: 20 },
    pie: { alignItems: 'center', paddingHorizontal: 20, paddingTop: spacing.sm, paddingBottom: spacing.lg },
});
