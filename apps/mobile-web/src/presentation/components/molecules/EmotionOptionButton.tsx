import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { EmotionState } from '@/domain/models';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import { Typography } from '@/presentation/components/atoms';

interface EmotionOptionButtonProps {
  emotion: EmotionState;
  emoji: string;
  selected: boolean;
  onPress: () => void;
}

export const EmotionOptionButton: React.FC<EmotionOptionButtonProps> = ({
  emotion,
  emoji,
  selected,
  onPress,
}) => {
  const isTalk = emotion === 'Quiero hablar';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor: selected
            ? isTalk
              ? colors.coralTint
              : colors.mintTint
            : colors.surface,
          borderColor: selected
            ? isTalk
              ? colors.empathyCoral
              : colors.primaryTeal
            : colors.borderLight,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Typography variant="body">{emoji}</Typography>
      <Typography
        variant="bodyBold"
        color={
          selected
            ? isTalk
              ? colors.empathyCoral
              : colors.primaryTeal
            : colors.nightSlate
        }
      >
        {emotion}
      </Typography>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderRadius: radii.miniCard,
    borderWidth: 1.5,
    minWidth: '46%',
    flexGrow: 1,
  },
});
