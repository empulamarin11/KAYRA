import React, { useCallback, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { colors, getViewportFormat, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { CardSurface } from '../../components/atoms/CardSurface.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { BadgeMedalItem } from '../../components/molecules/BadgeMedalItem.jsx';
import { StreakPointsCounter } from '../../components/molecules/StreakPointsCounter.jsx';
import { BehavioralBaselineCard } from '../../components/organisms/BehavioralBaselineCard.jsx';
import { BreathingGameCircle } from '../../components/organisms/BreathingGameCircle.jsx';
import { WeeklyRewardChest } from '../../components/organisms/WeeklyRewardChest.jsx';

export const CarrierKawsayScreen = () => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const isWide = format !== '9:16';
    const router = useRouter();
    const params = useLocalSearchParams();
    const vieneDeAsistente = params?.from === 'assistant';
    const rutaRetorno = typeof params?.returnTo === 'string' && params.returnTo.includes('/assistant')
        ? params.returnTo
        : '/(carrier)/assistant';
    const retornoTimerRef = useRef(null);

    const snapshot = useKayraStore((s) => s.snapshot);
    const completeBreathing = useKayraStore((s) => s.completeBreathingSession);
    const openWeeklyChest = useKayraStore((s) => s.openWeeklyChest);

    useEffect(() => () => {
        if (retornoTimerRef.current) {
            clearTimeout(retornoTimerRef.current);
            retornoTimerRef.current = null;
        }
    }, []);

    const programarRetornoAsistente = useCallback((estadoCompletado) => {
        if (!vieneDeAsistente)
            return;
        if (retornoTimerRef.current)
            clearTimeout(retornoTimerRef.current);
        retornoTimerRef.current = setTimeout(() => {
            router.replace({
                pathname: rutaRetorno,
                params: { completed: estadoCompletado },
            });
        }, 650);
    }, [vieneDeAsistente, router, rutaRetorno]);

    const handleCompleteBreathing = useCallback(() => {
        // Difiere fuera del actualizador de estado del temporizador de respiración.
        setTimeout(() => {
            void Promise.resolve(completeBreathing()).finally(() => {
                programarRetornoAsistente('breathing');
            });
        }, 0);
    }, [completeBreathing, programarRetornoAsistente]);

    const handleOpenWeeklyChest = useCallback(() => {
        void Promise.resolve(openWeeklyChest()).finally(() => {
            programarRetornoAsistente('chest');
        });
    }, [openWeeklyChest, programarRetornoAsistente]);

    return (<View style={styles.root}>
      {vieneDeAsistente ? (
        <CardSurface tone="mint" radius="card" padding={spacing.md} style={styles.assistantReturnBanner}>
          <Typography variant="caption" color={colors.primaryTeal} style={styles.assistantReturnText}>
            🎙️ Okey KAYRA te acompaña · Al completar tu rutina regresarás automáticamente al asistente.
          </Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver a Okey KAYRA"
            onPress={() => router.replace(rutaRetorno)}
            style={styles.assistantBackPill}
          >
            <Typography variant="micro" color={colors.primaryTeal}>
              Volver al asistente
            </Typography>
          </Pressable>
        </CardSurface>
      ) : null}

      <CardSurface tone="surface" radius="card" padding={spacing.lg} style={styles.headerCard}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Typography variant="h1" color={colors.nightSlate}>
              Bienestar KAWSAY
            </Typography>
            <Typography variant="caption" color={colors.mutedText}>
              Gamificación positiva sin penalizaciones · Meta semanal 300 pts
            </Typography>
          </View>
          <StreakPointsCounter points={snapshot.gamification.calm_points} streakDays={snapshot.gamification.streak_days}/>
        </View>
      </CardSurface>

      <View style={[styles.columns, isWide && styles.columnsWide]}>
        <View style={[styles.col, isWide && { flex: 1 }]}>
          <BehavioralBaselineCard kawsay={snapshot.kawsay} heartRateBpm={snapshot.telemetry.heart_rate_bpm} onCallLinea171={kayraUseCases.callLinea171Op6}/>

          <WeeklyRewardChest points={snapshot.gamification.calm_points} goal={snapshot.gamification.weekly_goal} unlocked={snapshot.gamification.chest_unlocked} opened={snapshot.gamification.chest_opened} onOpenChest={handleOpenWeeklyChest}/>
        </View>

        <View style={[styles.col, isWide && { flex: 1 }]}>
          <BreathingGameCircle onCompleteSession={handleCompleteBreathing}/>

          <CardSurface radius="card" padding={spacing.lg} style={styles.badgesCard}>
            <Typography variant="h2" color={colors.nightSlate}>
              Insignias de Cuidado
            </Typography>
            <View style={styles.badgesList}>
              {snapshot.gamification.badges.map((badge) => (<BadgeMedalItem key={badge.badge_id} badge={badge}/>))}
            </View>
          </CardSurface>
        </View>
      </View>
    </View>);
};
const styles = StyleSheet.create({
    root: {
        gap: spacing.lg,
    },
    assistantReturnBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },
    assistantReturnText: {
        flex: 1,
    },
    assistantBackPill: {
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: '#99F6E4',
        backgroundColor: colors.surface,
    },
    headerCard: {
        gap: spacing.sm,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        flexWrap: 'wrap',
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
    badgesCard: {
        gap: spacing.md,
    },
    badgesList: {
        gap: spacing.sm,
    },
});
