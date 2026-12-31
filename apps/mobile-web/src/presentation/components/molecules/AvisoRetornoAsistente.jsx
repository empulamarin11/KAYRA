import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';

/** Aviso de que Okey KAYRA acompaña la rutina, con salida manual hacia el asistente. */
export const AvisoRetornoAsistente = ({ onVolver }) => (
    <CardSurface tone="mint" radius="card" padding={spacing.md} style={styles.aviso}>
        <Typography variant="caption" color={colors.primaryTeal} style={styles.texto}>
            🎙️ Okey KAYRA te acompaña · Al completar tu rutina regresarás automáticamente al asistente.
        </Typography>
        <Pressable accessibilityRole="button" accessibilityLabel="Volver a Okey KAYRA" onPress={onVolver} hitSlop={10} style={styles.pildora}>
            <Typography variant="micro" color={colors.primaryTeal}>Volver al asistente</Typography>
        </Pressable>
    </CardSurface>
);

const styles = StyleSheet.create({
    aviso: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginTop: spacing.md },
    texto: { flex: 1 },
    pildora: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.pill, borderWidth: 1, borderColor: '#99F6E4', backgroundColor: colors.surface },
});
