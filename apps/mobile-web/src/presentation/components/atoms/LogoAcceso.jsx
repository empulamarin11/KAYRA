import React from 'react';
import { Image, StyleSheet } from 'react-native';

/** Logo de KAYRA en su recuadro menta, igual al de las pantallas de Figma (46 × 46, radio 16). */
export const LogoAcceso = ({ style }) => (
    <Image source={require('../../../../assets/acceso/logo-kayra.png')} style={[styles.logo, style]} accessibilityLabel="KAYRA" />
);

const styles = StyleSheet.create({
    logo: { width: 46, height: 46, borderRadius: 16 },
});
