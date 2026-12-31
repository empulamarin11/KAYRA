import React from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
import { MarcoFigma, useBordesFigma } from '../atoms/MarcoFigma.jsx';

/**
 * Plantilla de las pantallas de acceso (01–05).
 * @param {{children: React.ReactNode, fondo?: number|React.ReactElement, centrado?: boolean}} props
 *   fondo: imagen (require) o componente (p. ej. <FondoAcceso />) que va detrás de todo el contenido.
 *   centrado: true centra el contenido verticalmente (comportamiento anterior); false lo alinea arriba
 *   como en Figma y deja que el contenido ocupe todo el alto (para fijar un botón abajo).
 * En el teléfono todo va dentro de MarcoFigma: el diseño de 390 de ancho se amplía o reduce completo,
 * igual que en login y registro, para conservar las proporciones de Figma en cada pantalla.
 */
export const AuthOnboardingTemplate = ({ children, fondo, centrado = true }) => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const capaFondo = React.isValidElement(fondo)
        ? fondo
        : (fondo ? <Image source={fondo} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors/> : null);
    const esTelefono = format === '9:16';
    const { top, bottom } = useBordesFigma();
    const contenido = (<>
      {capaFondo}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={[
            styles.scrollContent,
            esTelefono && styles.telefono,
            !centrado && styles.arriba,
            !esTelefono && styles.wideCenter,
        ]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={[
            styles.cardContainer,
            !centrado && styles.altoCompleto,
            format === '16:9' && { maxWidth: 580 },
            format === '1:1' && { maxWidth: 520 },
        ]}>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>);
    if (esTelefono) {
        return (<MarcoFigma>
        <View style={[styles.safe, { paddingTop: top, paddingBottom: bottom }]}>{contenido}</View>
      </MarcoFigma>);
    }
    return <SafeAreaView style={styles.safe}>{contenido}</SafeAreaView>;
};
const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.canvasBg,
    },
    flex: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        padding: spacing.lg,
        justifyContent: 'center',
    },
    // Márgenes de Figma: 20 a los lados y el contenido pegado a la barra de estado.
    telefono: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 12,
    },
    arriba: {
        justifyContent: 'flex-start',
    },
    altoCompleto: {
        flexGrow: 1,
    },
    wideCenter: {
        alignItems: 'center',
        paddingVertical: spacing.xxl,
    },
    cardContainer: {
        width: '100%',
        gap: spacing.lg,
    },
});
