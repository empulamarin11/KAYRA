import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radii } from '@/infrastructure/theme/tokens';

interface IconWrapperProps {
  children: React.ReactNode;
  bg?: string;
  size?: number;
  style?: ViewStyle;
}

export const IconWrapper: React.FC<IconWrapperProps> = ({
  children,
  bg = colors.mintTint,
  size = 40,
  style,
}) => {
  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: radii.miniCard,
          backgroundColor: bg,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
