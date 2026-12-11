import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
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
    const snapshot = useKayraStore((s) => s.snapshot);
    const completeBreathing = useKayraStore((s) => s.completeBreathingSession);
    const openWeeklyChest = useKayraStore((s) => s.openWeeklyChest);
    return (<View style={styles.root}>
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

          <WeeklyRewardChest points={snapshot.gamification.calm_points} goal={snapshot.gamification.weekly_goal} unlocked={snapshot.gamification.chest_unlocked} opened={snapshot.gamification.chest_opened} onOpenChest={openWeeklyChest}/>
        </View>

        <View style={[styles.col, isWide && { flex: 1 }]}>
          <BreathingGameCircle onCompleteSession={completeBreathing}/>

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
