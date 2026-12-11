import React from 'react';
import { Platform, Switch } from 'react-native';
import { colors } from '../../../infrastructure/theme/tokens.js';
export const ToggleSwitch = ({ value, onValueChange, disabled = false, }) => {
    return (<Switch value={value} onValueChange={onValueChange} disabled={disabled} trackColor={{ false: colors.borderLight, true: colors.vitalEmerald }} thumbColor={Platform.OS === 'android' ? colors.white : undefined} ios_backgroundColor={colors.borderLight}/>);
};
