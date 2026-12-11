import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radii } from '../../../infrastructure/theme/tokens.js';
import { Typography } from './Typography';
export const AvatarCircle = ({ initials, size = 42, bg = colors.primaryTeal, }) => {
    return (<View style={[
            styles.circle,
            {
                width: size,
                height: size,
                borderRadius: radii.pill,
                backgroundColor: bg,
            },
        ]}>
      <Typography variant="bodyBold" color={colors.white}>
        {initials}
      </Typography>
    </View>);
};
const styles = StyleSheet.create({
    circle: {
        justifyContent: 'center',
        alignItems: 'center',
    },
});
