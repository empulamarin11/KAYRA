import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { ArrowLeftRight } from 'lucide-react-native';
import { UserRole } from '@/domain/models';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import { Typography } from '@/presentation/components/atoms';

interface RoleSwitchPillProps {
  currentRole: UserRole;
  onPress: () => void;
}

export const RoleSwitchPill: React.FC<RoleSwitchPillProps> = ({
  currentRole,
  onPress,
}) => {
  const nextLabel =
    currentRole === 'carrier'
      ? 'Cambiar vista de rol ⇄ (Mamá Elena)'
      : 'Cambiar vista de rol ⇄ (Camila)';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.pill, { opacity: pressed ? 0.8 : 1 }]}
    >
      <ArrowLeftRight size={14} color={colors.primaryTeal} />
      <Typography variant="caption" color={colors.primaryTeal}>
        {nextLabel}
      </Typography>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.mintTint,
    borderColor: '#99F6E4',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
});
