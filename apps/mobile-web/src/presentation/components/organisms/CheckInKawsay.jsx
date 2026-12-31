import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { TituloFigma } from '../atoms/TituloFigma.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { TextoFigma } from '../molecules/AccesoUI.jsx';

const EMOCIONES = [
    { valor: 'Tranquila', emoji: '😌' },
    { valor: 'Con energía', emoji: '⚡' },
    { valor: 'Cansada', emoji: '😴' },
    { valor: 'Quiero hablar', emoji: '💬' },
];

/** Check-in diario de Kawsay. Al elegir una emoción pasa a "Check-in completado" hasta el día siguiente. */
export const CheckInKawsay = ({ completado, emocion, onElegir }) => {
    const [enviando, setEnviando] = useState(false);
    const elegir = async (valor) => {
        setEnviando(true);
        try {
            await onElegir(valor);
        }
        finally {
            setEnviando(false);
        }
    };
    if (completado) {
        const elegida = EMOCIONES.find((e) => e.valor === emocion);
        return (
            <View style={[styles.tarjeta, styles.hecho]} accessibilityLiveRegion="polite">
                <TituloFigma color="#163C36" style={styles.titulo}>Check-in completado ✓</TituloFigma>
                <TextoFigma talla={14} alto={20}>
                    {elegida ? `Hoy te sientes: ${elegida.emoji} ${elegida.valor}. Gracias por contarlo.` : 'Gracias por contar cómo estás hoy.'}
                </TextoFigma>
            </View>
        );
    }
    return (
        <View style={styles.tarjeta}>
            <View style={styles.fila}>
                <TituloFigma color="#163C36" style={styles.titulo}>¿Cómo te sientes hoy?</TituloFigma>
                <TextoFigma talla={12} alto={16} fuerte color="#0F766E">+20 pts</TextoFigma>
            </View>
            <View style={styles.opciones}>
                {EMOCIONES.map(({ valor, emoji }) => (
                    <Pressable
                        key={valor}
                        onPress={() => elegir(valor)}
                        disabled={enviando}
                        accessibilityRole="button"
                        accessibilityLabel={`Me siento: ${valor}`}
                        style={({ pressed }) => [styles.opcion, (pressed || enviando) && styles.presionado]}
                    >
                        <Typography style={styles.emoji}>{emoji}</Typography>
                        <TextoFigma talla={13} alto={18} fuerte color="#163C36">{valor}</TextoFigma>
                    </Pressable>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    tarjeta: { gap: 12, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: '#DCEBE5', backgroundColor: '#FFFFFF' },
    hecho: { gap: 6, backgroundColor: '#E5F3E9' },
    fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    titulo: { fontSize: 17, lineHeight: 22 },
    opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    opcion: { flexGrow: 1, flexBasis: '45%', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 16, backgroundColor: '#E8F3EC' },
    emoji: { fontSize: 18, lineHeight: 24 },
    presionado: { opacity: 0.6 },
});
