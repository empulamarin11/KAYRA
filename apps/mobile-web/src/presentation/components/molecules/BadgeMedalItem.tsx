import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BadgeMedal } from '@/domain/models';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import { BadgePill, CardSurface, Typography } from '@/presentation/components/atoms';

interface BadgeMedalItemProps {
  badge: BadgeMedal;
}

export const BadgeMedalItem: React.FC<BadgeMedalItemProps> = ({ badge }) => {
  return (
    <CardSurface
      tone={badge.unlocked ? 'amber' : 'surface'}
      radius="miniCard"
      padding={spacing.md}
      style={{ opacity: badge.unlocked ? 1 : 0.65 }}
    >
      <View style={styles.row}>
        <Typography variant="h1">{badge.emoji}</Typography>
        <View style={styles.info}>
          <View style={styles.header}>
            <Typography variant="bodyBold" color={colors.nightSlate}>
              {badge.title}
            </Typography>
            <BadgePill
              label={badge.unlocked ? 'Activa' : 'Por desbloquear'}
              tone={badge.unlocked ? 'emerald' : 'neutral'}
            />
          </View>
          <Typography variant="caption" color={colors.mutedText}>
            {badge.description}
          </Typography>
        </View>
      </View>
    </CardSurface>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
