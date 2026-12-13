import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { ActiveRequestCard } from '../../components/organisms/ActiveRequestCard.jsx';

export const CaregiverRequestsScreen = () => {
    const snapshot = useKayraStore((s) => s.snapshot);
    const resolveCareRequest = useKayraStore((s) => s.resolveCareRequest);
    const requests = snapshot?.care_requests || [];

    return (
        <View style={styles.root}>
            <CardSurface tone="surface" radius="feature" padding={spacing.lg}>
                <Typography variant="h2" color={colors.nightSlate}>
                    Solicitudes de cuidado
                </Typography>
                <Typography variant="caption" color={colors.mutedText}>
                    Avisos recientes de {snapshot.carrier.full_name}
                </Typography>
            </CardSurface>

            {requests.length === 0 ? (
                <CardSurface tone="mint" radius="card" padding={spacing.lg}>
                    <Typography variant="body" color={colors.primaryTeal}>
                        No hay solicitudes pendientes por ahora.
                    </Typography>
                </CardSurface>
            ) : (
                requests.map((req) => (
                    <ActiveRequestCard key={req.id} request={req} onResolve={resolveCareRequest} />
                ))
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        gap: spacing.lg,
    },
});