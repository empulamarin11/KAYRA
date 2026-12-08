import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import { CardSurface, IconWrapper, Typography } from '@/presentation/components/atoms';

interface BiometricStatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: React.ReactNode;
  accentBg?: string;
  tone?: 'surface' | 'mint' | 'amber' | 'coral';
}

export const BiometricStatCard: React.FC<BiometricStatCardProps> = ({
  label,
  value,
  hint,
  icon,
  accentBg = colors.mintTint,
  tone = 'surface',
}) => {
  return (
    <CardSurface tone={tone} radius="miniCard" padding={spacing.md} style={styles.card}>
      <View style={styles.row}>
        <IconWrapper bg={accentBg} size={36}>
          {icon}
        </IconWrapper>
        <View style={styles.info}>
          <Typography variant="caption" color={colors.mutedText}>
            {label}
          </Typography>
          <Typography variant="mono" color={colors.nightSlate} style={styles.valueText}>
            {value}
          </Typography>
          {hint ? (
            <Typography variant="micro" color={colors.mutedText}>
              {hint}
            </Typography>
          ) : null}
        </View>
      </View>
    </CardSurface>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  valueText: {
    fontSize: 16,
  },
});
