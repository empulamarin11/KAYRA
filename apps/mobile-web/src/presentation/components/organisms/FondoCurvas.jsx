import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

/**
 * Fondo de curvas de nivel de "Mi ruta segura" en Figma. Son tres franjas del marco de 390 × 844:
 * la de arriba y la de abajo guardan su alto, y la del centro se estira según el teléfono.
 */
export const FondoCurvas = () => (
    <View style={styles.fondo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Image source={require('../../../../assets/acceso/curvas-superior.png')} resizeMode="stretch" style={styles.superior} />
        <Image source={require('../../../../assets/acceso/curvas-centro.png')} resizeMode="stretch" style={styles.centro} />
        <Image source={require('../../../../assets/acceso/curvas-inferior.png')} resizeMode="stretch" style={styles.inferior} />
    </View>
);

const styles = StyleSheet.create({
    fondo: { ...StyleSheet.absoluteFillObject, pointerEvents: 'none' },
    superior: { width: '100%', height: 300 },
    centro: { width: '100%', flex: 1 },
    inferior: { width: '100%', height: 197 },
});
