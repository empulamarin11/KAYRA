import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BadgePill } from '@/presentation/components/atoms';
import { spacing } from '@/infrastructure/theme/tokens';

interface StreakPointsCounterProps {
  points: number;
  streakDays: number;
}

export const StreakPointsCounter: React.FC<StreakPointsCounterProps> = ({
  points,
  streakDays,
}) => {
  return (
    <View style={styles.row}>
      <BadgePill label={`🔥 ${streakDays} días`} tone="amber" />
      <BadgePill label={`✨ ${points} pts`} tone="emerald" />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
