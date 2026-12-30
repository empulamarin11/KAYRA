import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { FondoAcceso } from '../organisms/FondoAcceso.jsx';
import { MarcoFigma, useBordesFigma } from '../atoms/MarcoFigma.jsx';

const ANCHO_MAXIMO = 480;

/**
 * Fondo de atmósfera de Figma con otros colores.
 * @param {{id?: string, colores?: string[]}} props id: único por pantalla. colores: inicio, centro y fin.
 */
export const FondoAtmosfera = ({ id = 'atmosferaAcceso', colores }) => <FondoAcceso id={id} colores={colores} />;

/**
 * Plantilla de iniciar sesión y registro (Figma 02 a 05).
 * @param {{children: React.ReactNode, pie?: React.ReactNode}} props pie: acción principal, fija en la parte inferior.
 */
export const AccesoTemplate = ({ children, pie }) => {
    // Figma deja el botón pegado a la barra inferior del teléfono; sin esa barra necesita su propio margen.
    const { top, bottom } = useBordesFigma();
    return (
        <MarcoFigma>
            <View style={[styles.raiz, { paddingTop: top, paddingBottom: bottom }]}>
                <FondoAcceso />
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
                    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                        <View style={styles.columna}>{children}</View>
                    </ScrollView>
                    {pie ? <View style={[styles.pie, { paddingBottom: bottom > 20 ? 3 : spacing.lg }]}><View style={styles.columna}>{pie}</View></View> : null}
                </KeyboardAvoidingView>
            </View>
        </MarcoFigma>
    );
};

const styles = StyleSheet.create({
    raiz: { flex: 1, backgroundColor: colors.canvasBg },
    flex: { flex: 1 },
    contenido: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 20, paddingTop: 2, paddingBottom: spacing.xl },
    columna: { width: '100%', maxWidth: ANCHO_MAXIMO },
    pie: { alignItems: 'center', paddingHorizontal: 20, paddingTop: spacing.sm },
});
