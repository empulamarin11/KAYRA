import React from 'react';
import { StyleSheet, View } from 'react-native';
import { KayraLogo } from './KayraLogo.jsx';

/** Logo de KAYRA en su recuadro menta, con las medidas de Figma (46 × 46, radio 16). */
export const LogoAcceso = ({ style }) => (
    <View style={[styles.recuadro, style]} accessible accessibilityRole="image" accessibilityLabel="KAYRA">
        <KayraLogo size={34} />
    </View>
);

const styles = StyleSheet.create({
    recuadro: { width: 46, height: 46, borderRadius: 16, paddingBottom: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E7F7EF' },
});
