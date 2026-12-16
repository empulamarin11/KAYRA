import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BadgePill } from '../../components/atoms/BadgePill.jsx';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { HeaderGreeting } from '../../components/molecules/HeaderGreeting.jsx';
import { DirectCareActionsPanel } from '../../components/organisms/DirectCareActionsPanel.jsx';
import { EmotionCheckInPanel } from '../../components/organisms/EmotionCheckInPanel.jsx';

export const CarrierTodayScreen = () => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const isWide = format !== '9:16';
    const router = useRouter();
    const snapshot = useKayraStore((s) => s.snapshot);
    const submitEmotionCheckIn = useKayraStore((s) => s.submitEmotionCheckIn);
    const sendCareRequest = useKayraStore((s) => s.sendCareRequest);

    const navigateSafe = (path) => {
        try {
            router.push(path);
        } catch {
            // Ruta pendiente en el siguiente módulo
        }
    };

    return (
        <View style={styles.root}>
            <CardSurface tone="surface" radius="feature" padding={spacing.lg} style={styles.heroCard}>
                <View style={styles.heroTop}>
                    <View style={styles.heroInfo}>
                        <HeaderGreeting
                            name={snapshot.carrier.full_name}
                            subtitle={`Conectada con ${snapshot.caregiver.full_name}`}
                            initials={snapshot.carrier.full_name.slice(0, 1).toUpperCase()}
                        />
                        <View style={styles.pointsRow}>
                            <BadgePill label={`✨ ${snapshot.gamification.calm_points} pts`} tone="amber" />
                        </View>
                    </View>

                    <View style={styles.quickActions}>
                        <Pressable
                            onPress={() => navigateSafe('/assistant')}
                            style={({ pressed }) => [styles.assistantBtn, pressed && { opacity: 0.88 }]}
                        >
                            <Typography variant="captionBold" color={colors.white}>
                                ✨ Asistente
                            </Typography>
                        </Pressable>
                        <Pressable
                            onPress={() => navigateSafe('/guide')}
                            style={({ pressed }) => [styles.guideBtn, pressed && { opacity: 0.88 }]}
                        >
                            <Typography variant="captionBold" color={colors.nightSlate}>
                                Guía
                            </Typography>
                        </Pressable>
                    </View>
                </View>
            </CardSurface>

            <View style={[styles.columns, isWide && styles.columnsWide]}>
                <View style={[styles.col, isWide && { flex: 1.1 }]}>
                    <EmotionCheckInPanel
                        selectedEmotion={snapshot.latest_emotion}
                        onSelectEmotion={submitEmotionCheckIn}
                    />
                </View>

                <View style={[styles.col, isWide && { flex: 0.9 }]}>
                    <DirectCareActionsPanel
                        caregiverName={snapshot.caregiver.full_name}
                        onNeedToTalk={() => sendCareRequest('need_to_talk')}
                        onAccompanyRoute={() => sendCareRequest('accompany_route')}
                    />
                    <CardSurface tone="mint" radius="card" padding={spacing.md}>
                        <Typography variant="caption" color={colors.primaryTeal}>
                            💚 Tu aviso llega al instante a {snapshot.caregiver.full_name}.
                        </Typography>
                    </CardSurface>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        gap: spacing.lg,
    },
    heroCard: {
        gap: spacing.md,
    },
    heroTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: spacing.sm,
    },
    heroInfo: {
        flex: 1,
        gap: spacing.xs,
    },
    pointsRow: {
        alignSelf: 'flex-start',
        marginTop: 2,
    },
    quickActions: {
        gap: spacing.xs,
        alignItems: 'flex-end',
    },
    assistantBtn: {
        backgroundColor: colors.primaryTeal,
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: 6,
        borderRadius: 999,
    },
    guideBtn: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.borderLight,
        paddingHorizontal: spacing.sm + 4,
        paddingVertical: 6,
        borderRadius: 999,
    },
    columns: {
        gap: spacing.lg,
    },
    columnsWide: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    col: {
        gap: spacing.lg,
    },
});