import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { Button } from '../atoms/Button.jsx';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';

export const ActiveRequestCard = ({ request, onResolve }) => {
    if (!request) return null;

    const isTalk = request.type === 'need_to_talk';
    const title = isTalk ? 'Quiere hablar contigo' : 'Pide acompañamiento en ruta';
    const badgeLabel = request.status === 'resolved' ? 'Atendida' : 'Pendiente';

    return (
        <CardSurface tone={isTalk ? 'coral' : 'mint'} radius="card" padding={spacing.lg} style={styles.card}>
            <View style={styles.header}>
                <Typography variant="h3" color={colors.nightSlate}>
                    {title}
                </Typography>
                <BadgePill label={badgeLabel} tone={isTalk ? 'coral' : 'emerald'} />
            </View>
            {request.note ? (
                <Typography variant="body" color={colors.mutedText}>
                    {request.note}
                </Typography>
            ) : null}
            {onResolve && request.status !== 'resolved' ? (
                <Button label="Marcar como atendida" variant="primary" onPress={() => onResolve(request.id)} />
            ) : null}
        </CardSurface>
    );
};

const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
});