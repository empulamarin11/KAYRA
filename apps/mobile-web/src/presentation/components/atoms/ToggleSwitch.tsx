import React from 'react';
import { Platform, Switch } from 'react-native';
import { colors } from '@/infrastructure/theme/tokens';

interface ToggleSwitchProps {
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  value,
  onValueChange,
  disabled = false,
}) => {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: colors.borderLight, true: colors.vitalEmerald }}
      thumbColor={Platform.OS === 'android' ? colors.white : undefined}
      ios_backgroundColor={colors.borderLight}
    />
  );
};
