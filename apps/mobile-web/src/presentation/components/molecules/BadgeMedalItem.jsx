import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Medalla } from '../atoms/IconosKawsay.jsx';
import { TextoFigma } from './AccesoUI.jsx';

/** Insignia de calma. badge: {id, nombre, desbloqueada}. */
export const BadgeMedalItem = ({ badge }) => {
    const estado = badge.desbloqueada ? 'Desbloqueada' : 'En progreso';
    return (
        <View style={styles.insignia} accessible accessibilityLabel={`${badge.nombre}: ${estado}`}>
            <Medalla id={badge.id} desbloqueada={badge.desbloqueada} />
            <View style={styles.nombre}>
                <TextoFigma talla={11} alto={13} fuerte color="#163C36" align="center">{badge.nombre}</TextoFigma>
            </View>
            <TextoFigma talla={9.5} alto={12} color={badge.desbloqueada ? '#0F766E' : '#405C53'} align="center">{estado}</TextoFigma>
        </View>
    );
};

const styles = StyleSheet.create({
    insignia: { width: 88, alignItems: 'center' },
    nombre: { minHeight: 26, marginTop: -4 },
});
