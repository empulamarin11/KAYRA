import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ESTADO_COFRE } from '../../../domain/wellness/experienciaKawsay.js';
import { IconoCofre } from '../atoms/IconosKawsay.jsx';
import { TituloKawsay } from '../atoms/TituloKawsay.jsx';
import { TextoFigma } from '../molecules/AccesoUI.jsx';

/** Cofre semanal: cerrado hasta la meta, listo para abrir al tocarlo y abierto. */
export const WeeklyRewardChest = ({ estado, goal, onOpenChest }) => {
    const cerrado = estado === ESTADO_COFRE.CERRADO;
    const listo = estado === ESTADO_COFRE.LISTO;
    const detalle = cerrado ? `Se abre con ${goal} pts` : listo ? '¡Listo! Toca para abrirlo' : '¡Cofre abierto!';
    const color = cerrado ? '#163C36' : '#663C0B';
    return (
        <Pressable
            onPress={onOpenChest}
            disabled={!listo}
            accessibilityRole={listo ? 'button' : undefined}
            accessibilityLabel={`Cofre semanal. ${detalle}`}
            style={({ pressed }) => [styles.tarjeta, !cerrado && styles.ambar, listo && styles.listo, pressed && styles.presionado]}
        >
            <View style={styles.cofre}><IconoCofre /></View>
            <View style={styles.textos}>
                <TituloKawsay color={color} style={styles.titulo}>Cofre semanal</TituloKawsay>
                <TextoFigma talla={15} alto={20} fuerte={listo} color={cerrado ? '#405C53' : color}>{detalle}</TextoFigma>
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    tarjeta: { height: 106, flexDirection: 'row', gap: 29, paddingLeft: 17, paddingTop: 20, borderRadius: 24, borderWidth: 1, borderColor: 'transparent', backgroundColor: '#EDF5EE' },
    ambar: { backgroundColor: '#FFF1D7' },
    listo: { borderColor: '#F59E0B' },
    presionado: { opacity: 0.85 },
    cofre: { marginTop: 5 },
    textos: { flex: 1, gap: 9 },
    titulo: { fontSize: 18.5, lineHeight: 23 },
});
