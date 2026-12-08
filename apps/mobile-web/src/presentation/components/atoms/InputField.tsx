import React from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import { Typography } from './Typography';

interface InputFieldProps extends TextInputProps {
  label?: string;
  helperText?: string;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  helperText,
  style,
  ...rest
}) => {
  return (
    <View style={styles.container}>
      {label ? (
        <Typography variant="caption" color={colors.nightSlate}>
          {label}
        </Typography>
      ) : null}
      <TextInput
        placeholderTextColor={colors.mutedText}
        style={[styles.input, style]}
        {...rest}
      />
      {helperText ? (
        <Typography variant="micro" color={colors.mutedText}>
          {helperText}
        </Typography>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  input: {
    minHeight: 46,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.nightSlate,
  },
});
