import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';

export type CardTone = 'surface' | 'mint' | 'amber' | 'coral';

interface CardSurfaceProps {
  children: React.ReactNode;
  tone?: CardTone;
  radius?: 'miniCard' | 'card' | 'feature';
  padding?: number;
  style?: ViewStyle;
}

const cardToneMap: Record<CardTone, { bg: string; border: string }> = {
  surface: { bg: colors.surface, border: colors.borderLight },
  mint: { bg: colors.mintTint, border: '#99F6E4' },
  amber: { bg: colors.amberTint, border: '#FDE68A' },
  coral: { bg: colors.coralTint, border: '#FECDD3' },
};

export const CardSurface: React.FC<CardSurfaceProps> = ({
  children,
  tone = 'surface',
  radius = 'card',
  padding = spacing.lg,
  style,
}) => {
  const t = cardToneMap[tone];
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: t.bg,
          borderColor: t.border,
          borderRadius: radii[radius],
          padding,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    shadowColor: '#0B2926',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 2,
  },
});
