import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Gift } from 'lucide-react-native';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import {
  BadgePill,
  Button,
  CardSurface,
  IconWrapper,
  ProgressBar,
  Typography,
} from '@/presentation/components/atoms';

interface WeeklyRewardChestProps {
  points: number;
  goal: number;
  unlocked: boolean;
  opened: boolean;
  onOpenChest: () => void;
}

export const WeeklyRewardChest: React.FC<WeeklyRewardChestProps> = ({
  points,
  goal,
  unlocked,
  opened,
  onOpenChest,
}) => {
  const remaining = Math.max(0, goal - points);

  return (
    <CardSurface
      tone={unlocked ? 'amber' : 'surface'}
      radius="feature"
      padding={spacing.lg}
      style={styles.card}
    >
      <View style={styles.row}>
        <IconWrapper bg={unlocked ? '#FDE68A' : '#F1F5F9'} size={48}>
          <Gift size={24} color={unlocked ? '#B45309' : colors.mutedText} />
        </IconWrapper>
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Typography variant="h2" color={colors.nightSlate}>
              {opened ? '🎉 Cofre Semanal Abierto' : 'Cofre Semanal de Bienestar'}
            </Typography>
            <BadgePill
              label={`${points} / ${goal} pts`}
              tone={unlocked ? 'emerald' : 'amber'}
              mono
            />
          </View>
          <Typography variant="caption" color={colors.mutedText}>
            {opened
              ? '¡Meta cumplida! Recompensa familiar activada sin penalizaciones.'
              : unlocked
                ? '¡Alcanzaste los 300 puntos! Toca para abrir tu cofre semanal.'
                : `Te faltan ${remaining} pts. Haz un check-in (+20) o respira 4s/6s (+40).`}
          </Typography>
        </View>
      </View>

      <ProgressBar
        current={points}
        goal={goal}
        fillColor={unlocked ? colors.vitalEmerald : colors.warmAmber}
        height={12}
      />

      {unlocked && !opened ? (
        <Button
          label="🎉 Abrir Cofre Semanal"
          variant="amber"
          onPress={onOpenChest}
        />
      ) : null}
    </CardSurface>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
