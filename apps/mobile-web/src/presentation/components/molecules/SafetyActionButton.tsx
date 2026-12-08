import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import { IconWrapper, Typography } from '@/presentation/components/atoms';

interface SafetyActionButtonProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  tone: 'coral' | 'teal' | 'emerald';
  onPress: () => void;
}

const mapTone = {
  coral: { bg: colors.empathyCoral, iconBg: 'rgba(255,255,255,0.2)', sub: '#FFE4E6', text: colors.white },
  teal: { bg: colors.primaryTeal, iconBg: 'rgba(255,255,255,0.2)', sub: '#CCFBF1', text: colors.white },
  emerald: { bg: colors.vitalEmerald, iconBg: 'rgba(255,255,255,0.2)', sub: '#D1FAE5', text: colors.white },
};

export const SafetyActionButton: React.FC<SafetyActionButtonProps> = ({
  title,
  subtitle,
  icon,
  tone,
  onPress,
}) => {
  const palette = mapTone[tone];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: palette.bg, opacity: pressed ? 0.88 : 1 },
      ]}
    >
      <IconWrapper bg={palette.iconBg} size={44}>
        {icon}
      </IconWrapper>
      <View style={styles.copy}>
        <Typography variant="h3" color={palette.text}>
          {title}
        </Typography>
        <Typography variant="caption" color={palette.sub}>
          {subtitle}
        </Typography>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 68,
    padding: spacing.md,
    borderRadius: radii.card,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
});
