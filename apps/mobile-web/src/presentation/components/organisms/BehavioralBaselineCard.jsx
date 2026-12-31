import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconoLatidos, IconoSueno } from '../atoms/IconosKawsay.jsx';
import { TituloKawsay } from '../atoms/TituloKawsay.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { TextoFigma } from '../molecules/AccesoUI.jsx';

const Dato = ({ icono, nombre, valor, fondo }) => (
    <View style={[styles.dato, { backgroundColor: fondo }]} accessible accessibilityLabel={`${nombre}: ${valor}`}>
        <View style={styles.icono}>{icono}</View>
        <TextoFigma talla={14} alto={18} fuerte color="#405C53" align="center" style={styles.nombre}>{nombre}</TextoFigma>
        <TituloKawsay color="#163C36" align="center" style={styles.valor}>{valor}</TituloKawsay>
    </View>
);

/** Las tres tarjetas de "Mi Calma": sueño y latidos de la pulsera, y calma según la línea base de 7 días. */
export const BehavioralBaselineCard = ({ kawsay, heartRateBpm, calma }) => (
    <View style={styles.fila}>
        <Dato icono={<IconoSueno />} nombre="Sueño" valor={`${kawsay.sleep_mean_hours.toFixed(1)} h`} fondo="#E8EFF9" />
        <Dato icono={<IconoLatidos />} nombre="Latidos" valor={heartRateBpm ?? '—'} fondo="#FCE6EB" />
        <Dato icono={<Typography style={styles.emoji}>🌿</Typography>} nombre="Calma" valor={calma} fondo="#E5F3E9" />
    </View>
);

const styles = StyleSheet.create({
    fila: { flexDirection: 'row', gap: 7.5 },
    dato: { flex: 1, height: 124, borderRadius: 20, alignItems: 'center', paddingTop: 11 },
    icono: { height: 34, justifyContent: 'center' },
    emoji: { fontSize: 27, lineHeight: 34 },
    nombre: { marginTop: 12 },
    valor: { fontSize: 24, lineHeight: 30, marginTop: 2 },
});
