import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import { Typography } from './Typography';

export type ButtonVariant =
  | 'primary'
  | 'emerald'
  | 'amber'
  | 'coral'
  | 'outline'
  | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
}

const paletteMap: Record<
  ButtonVariant,
  { bg: string; text: string; border: string }
> = {
  primary: { bg: colors.primaryTeal, text: colors.white, border: colors.primaryTeal },
  emerald: { bg: colors.vitalEmerald, text: colors.white, border: colors.vitalEmerald },
  amber: { bg: colors.warmAmber, text: colors.nightSlate, border: colors.warmAmber },
  coral: { bg: colors.empathyCoral, text: colors.white, border: colors.empathyCoral },
  outline: { bg: colors.surface, text: colors.primaryTeal, border: colors.borderLight },
  ghost: { bg: 'transparent', text: colors.primaryTeal, border: 'transparent' },
};

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  style,
  fullWidth = true,
}) => {
  const palette = paletteMap[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: disabled ? 0.5 : pressed ? 0.86 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <View style={styles.content}>
          {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
          <Typography variant="bodyBold" color={palette.text} align="center">
            {label}
          </Typography>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: radii.card,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  iconSlot: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
