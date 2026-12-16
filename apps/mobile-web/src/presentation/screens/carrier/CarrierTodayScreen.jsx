import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BookOpen, Sparkles } from 'lucide-react-native';
import { colors, getViewportFormat, radii, spacing } from '../../../infrastructure/theme/tokens.js';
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
                {/* Nivel 1: Saludo y vínculo a ancho completo (sin encimarse) */}
                <HeaderGreeting
                    name={snapshot.carrier.full_name}
                    subtitle={`Conectada con ${snapshot.caregiver.full_name}`}
                    initials={snapshot.carrier.full_name.slice(0, 1).toUpperCase()}
                />

                <View style={styles.heroDivider} />

                {/* Nivel 2: Puntos a la izquierda + Asistente y Guía alineados a la derecha */}
                <View style={styles.heroFooter}>
                    <BadgePill label={`✨ ${snapshot.gamification.calm_points} pts`} tone="amber" />

                    <View style={styles.quickActions}>
                        <Pressable
                            onPress={() => navigateSafe('/assistant')}
                            style={({ pressed }) => [styles.assistantBtn, pressed && styles.btnPressed]}
                        >
                            <Sparkles size={14} color={colors.white} />
                            <Typography variant="captionBold" color={colors.white}>
                                Asistente
                            </Typography>
                        </Pressable>

                        <Pressable
                            onPress={() => navigateSafe('/guide')}
                            style={({ pressed }) => [styles.guideBtn, pressed && styles.btnPressed]}
                        >
                            <BookOpen size={14} color={colors.primaryTeal} />
                            <Typography variant="captionBold" color={colors.primaryTeal}>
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
    heroDivider: {
        height: 1,
        backgroundColor: colors.borderLight,
    },
    heroFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
    quickActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs + 2,
    },
    assistantBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        height: 32,
        backgroundColor: colors.primaryTeal,
        paddingHorizontal: spacing.md,
        borderRadius: radii.pill,
    },
    guideBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        height: 32,
        backgroundColor: colors.mintTint,
        borderWidth: 1,
        borderColor: '#99F6E4',
        paddingHorizontal: spacing.md,
        borderRadius: radii.pill,
    },
    btnPressed: {
        opacity: 0.85,
        transform: [{ scale: 0.98 }],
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