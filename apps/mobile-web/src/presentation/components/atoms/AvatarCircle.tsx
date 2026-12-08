import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radii } from '@/infrastructure/theme/tokens';
import { Typography } from './Typography';

interface AvatarCircleProps {
  initials: string;
  size?: number;
  bg?: string;
}

export const AvatarCircle: React.FC<AvatarCircleProps> = ({
  initials,
  size = 42,
  bg = colors.primaryTeal,
}) => {
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: radii.pill,
          backgroundColor: bg,
        },
      ]}
    >
      <Typography variant="bodyBold" color={colors.white}>
        {initials}
      </Typography>
    </View>
  );
};

const styles = StyleSheet.create({
  circle: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
