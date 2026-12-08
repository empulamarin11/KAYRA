import React from 'react';
import { Platform, Text, TextProps, TextStyle } from 'react-native';
import { colors, typography } from '@/infrastructure/theme/tokens';

export type TypographyVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodyBold'
  | 'caption'
  | 'micro'
  | 'mono';

interface TypographyProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

const variantStyles: Record<TypographyVariant, TextStyle> = {
  display: {
    fontSize: typography.sizes.display,
    lineHeight: 38,
    fontWeight: '800',
    fontFamily: Platform.OS === 'web' ? typography.fallbackFonts.display : typography.fonts.display,
  },
  h1: {
    fontSize: typography.sizes.h1,
    lineHeight: 30,
    fontWeight: '700',
    fontFamily: Platform.OS === 'web' ? typography.fallbackFonts.display : typography.fonts.heading,
  },
  h2: {
    fontSize: typography.sizes.h2,
    lineHeight: 24,
    fontWeight: '700',
    fontFamily: Platform.OS === 'web' ? typography.fallbackFonts.display : typography.fonts.heading,
  },
  h3: {
    fontSize: typography.sizes.h3,
    lineHeight: 22,
    fontWeight: '600',
    fontFamily: Platform.OS === 'web' ? typography.fallbackFonts.body : typography.fonts.bodySemiBold,
  },
  body: {
    fontSize: typography.sizes.body,
    lineHeight: 20,
    fontWeight: '400',
    fontFamily: Platform.OS === 'web' ? typography.fallbackFonts.body : typography.fonts.body,
  },
  bodyBold: {
    fontSize: typography.sizes.body,
    lineHeight: 20,
    fontWeight: '600',
    fontFamily: Platform.OS === 'web' ? typography.fallbackFonts.body : typography.fonts.bodySemiBold,
  },
  caption: {
    fontSize: typography.sizes.caption,
    lineHeight: 16,
    fontWeight: '500',
    fontFamily: Platform.OS === 'web' ? typography.fallbackFonts.body : typography.fonts.bodyMedium,
  },
  micro: {
    fontSize: typography.sizes.micro,
    lineHeight: 14,
    fontWeight: '600',
    fontFamily: Platform.OS === 'web' ? typography.fallbackFonts.body : typography.fonts.bodySemiBold,
  },
  mono: {
    fontSize: typography.sizes.caption,
    lineHeight: 18,
    fontWeight: '600',
    fontFamily: Platform.OS === 'web' ? typography.fallbackFonts.mono : typography.fonts.mono,
    letterSpacing: 0.4,
  },
};

export const Typography: React.FC<TypographyProps> = ({
  variant = 'body',
  color = colors.nightSlate,
  align = 'left',
  style,
  children,
  ...rest
}) => {
  return (
    <Text
      style={[variantStyles[variant], { color, textAlign: align }, style]}
      {...rest}
    >
      {children}
    </Text>
  );
};
