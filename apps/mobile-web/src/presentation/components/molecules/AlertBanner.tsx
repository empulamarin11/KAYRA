import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { X } from 'lucide-react-native';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import { CardSurface, Typography } from '@/presentation/components/atoms';

interface AlertBannerProps {
  tone: 'emerald' | 'amber' | 'coral' | 'teal';
  title: string;
  message: string;
  onDismiss?: () => void;
}

const mapCardTone = {
  emerald: 'mint',
  teal: 'mint',
  amber: 'amber',
  coral: 'coral',
} as const;

export const AlertBanner: React.FC<AlertBannerProps> = ({
  tone,
  title,
  message,
  onDismiss,
}) => {
  return (
    <CardSurface tone={mapCardTone[tone]} radius="miniCard" padding={spacing.md}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <Typography variant="bodyBold" color={colors.nightSlate}>
            {title}
          </Typography>
          <Typography variant="caption" color={colors.mutedText}>
            {message}
          </Typography>
        </View>
        {onDismiss ? (
          <Pressable onPress={onDismiss} hitSlop={8}>
            <X size={18} color={colors.mutedText} />
          </Pressable>
        ) : null}
      </View>
    </CardSurface>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
});
