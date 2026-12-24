import React from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';

/**
 * Plantilla de las pantallas de acceso (01–05).
 * @param {{children: React.ReactNode, fondo?: number, centrado?: boolean}} props
 *   fondo: imagen de atmósfera de Figma que va detrás de todo el contenido (opcional).
 *   centrado: true centra el contenido verticalmente (comportamiento anterior); false lo alinea arriba como en Figma.
 */
export const AuthOnboardingTemplate = ({ children, fondo, centrado = true }) => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    return (<SafeAreaView style={styles.safe}>
      {fondo ? (<Image source={fondo} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors/>) : null}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={[
            styles.scrollContent,
            !centrado && styles.arriba,
            format !== '9:16' && styles.wideCenter,
        ]} showsVerticalScrollIndicator={false}>
          <View style={[
            styles.cardContainer,
            format === '16:9' && { maxWidth: 580 },
            format === '1:1' && { maxWidth: 520 },
        ]}>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>);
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
    arriba: {
        justifyContent: 'flex-start',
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
