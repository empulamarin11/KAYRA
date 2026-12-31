import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, } from 'react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from './Typography';
const paletteMap = {
    primary: { bg: colors.primaryTeal, text: colors.white, border: colors.primaryTeal },
    emerald: { bg: colors.vitalEmerald, text: colors.white, border: colors.vitalEmerald },
    amber: { bg: colors.warmAmber, text: colors.nightSlate, border: colors.warmAmber },
    coral: { bg: colors.empathyCoral, text: colors.white, border: colors.empathyCoral },
    outline: { bg: colors.surface, text: colors.primaryTeal, border: colors.borderLight },
    ghost: { bg: 'transparent', text: colors.primaryTeal, border: 'transparent' },
};
export const Button = ({ label, onPress, variant = 'primary', icon, disabled = false, loading = false, style, fullWidth = true, }) => {
    const palette = paletteMap[variant] || paletteMap.primary;
    return (<Pressable onPress={onPress} disabled={disabled || loading} style={({ pressed }) => [
            styles.base,
            {
                backgroundColor: palette.bg,
                borderColor: palette.border,
                opacity: disabled ? 0.5 : pressed ? 0.86 : 1,
                alignSelf: fullWidth ? 'stretch' : 'flex-start',
            },
            style,
        ]} accessibilityRole="button" accessibilityLabel={label}>
      {loading ? (<ActivityIndicator color={palette.text}/>) : (<View style={styles.content}>
          {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
          <Typography variant="bodyBold" color={palette.text} align="center">
            {label}
          </Typography>
        </View>)}
    </Pressable>);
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
