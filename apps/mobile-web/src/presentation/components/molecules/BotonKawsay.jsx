import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { TextoFigma } from './AccesoUI.jsx';

/** Botón plano de Kawsay. Va en menta salvo que se pase `solido`. */
export const BotonKawsay = ({ etiqueta, onPress, icono, solido = false, talla = 16, estilo }) => (
    <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        style={({ pressed }) => [styles.boton, solido && styles.solido, estilo, pressed && styles.presionado]}
    >
        {icono}
        <TextoFigma talla={talla} alto={22} fuerte color={solido ? '#FFFFFF' : '#115E59'} align="center">{etiqueta}</TextoFigma>
    </Pressable>
);

const styles = StyleSheet.create({
    boton: { minHeight: 50, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 25, paddingHorizontal: 16, backgroundColor: '#E2F1E9' },
    solido: { backgroundColor: '#0F766E' },
    presionado: { opacity: 0.85 },
});
