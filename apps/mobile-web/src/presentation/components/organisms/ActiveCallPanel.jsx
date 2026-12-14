import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { Button } from '../atoms/Button.jsx';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';

export const ActiveCallPanel = ({ isActive, participantName = 'Cuidado KAYRA', onEndCall }) => {
    if (!isActive) return null;

    return (
        <CardSurface tone="mint" radius="card" padding={spacing.lg} style={styles.card}>
            <View style={styles.topRow}>
                <Typography variant="h3" color={colors.nightSlate}>
                    En conversación con {participantName}
                </Typography>
                <BadgePill label="Activa" tone="emerald" />
            </View>
            <Typography variant="caption" color={colors.mutedText}>
                Canal directo de acompañamiento habilitado.
            </Typography>
            {onEndCall ? (
                <Button label="Finalizar" variant="secondary" onPress={onEndCall} />
            ) : null}
        </CardSurface>
    );
};

const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
});