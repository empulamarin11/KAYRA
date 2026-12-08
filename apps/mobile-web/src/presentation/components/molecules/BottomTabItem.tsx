import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import { Typography } from '@/presentation/components/atoms';

interface BottomTabItemProps {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  badgeCount?: number;
  onPress: () => void;
}

export const BottomTabItem: React.FC<BottomTabItemProps> = ({
  label,
  icon,
  active,
  badgeCount = 0,
  onPress,
}) => {
  return (
    <Pressable onPress={onPress} style={styles.item}>
      <View
        style={[
          styles.iconPill,
          active && { backgroundColor: colors.mintTint },
        ]}
      >
        {icon}
        {badgeCount > 0 ? (
          <View style={styles.badge}>
            <Typography variant="micro" color={colors.white}>
              {badgeCount}
            </Typography>
          </View>
        ) : null}
      </View>
      <Typography
        variant="micro"
        color={active ? colors.primaryTeal : colors.mutedText}
      >
        {label}
      </Typography>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    gap: 2,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radii.pill,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.empathyCoral,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
});
