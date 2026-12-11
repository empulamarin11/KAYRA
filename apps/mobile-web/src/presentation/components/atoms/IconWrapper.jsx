import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radii } from '../../../infrastructure/theme/tokens.js';
export const IconWrapper = ({ children, bg = colors.mintTint, size = 40, style, }) => {
    return (<View style={[
            styles.wrap,
            {
                width: size,
                height: size,
                borderRadius: radii.miniCard,
                backgroundColor: bg,
            },
            style,
        ]}>
      {children}
    </View>);
};
const styles = StyleSheet.create({
    wrap: {
        justifyContent: 'center',
        alignItems: 'center',
    },
});
