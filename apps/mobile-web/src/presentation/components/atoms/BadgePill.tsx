import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import { Typography } from './Typography';

export type BadgeTone = 'teal' | 'emerald' | 'amber' | 'coral' | 'neutral';

interface BadgePillProps {
  label: string;
  tone?: BadgeTone;
  leftSlot?: React.ReactNode;
  mono?: boolean;
  style?: ViewStyle;
}

const toneStyles: Record<BadgeTone, { bg: string; text: string; border: string }> = {
  teal: { bg: colors.mintTint, text: colors.primaryTeal, border: '#99F6E4' },
  emerald: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  amber: { bg: colors.amberTint, text: '#B45309', border: '#FDE68A' },
  coral: { bg: colors.coralTint, text: colors.empathyCoral, border: '#FECDD3' },
  neutral: { bg: '#F1F5F9', text: colors.mutedText, border: colors.borderLight },
};

export const BadgePill: React.FC<BadgePillProps> = ({
  label,
  tone = 'teal',
  leftSlot,
  mono = false,
  style,
}) => {
  const t = toneStyles[tone];
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: t.bg, borderColor: t.border },
        style,
      ]}
    >
      {leftSlot ? <View style={styles.slot}>{leftSlot}</View> : null}
      <Typography variant={mono ? 'mono' : 'caption'} color={t.text}>
        {label}
      </Typography>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    gap: 6,
  },
  slot: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
