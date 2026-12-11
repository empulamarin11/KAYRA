import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../../infrastructure/theme/tokens.js';
export const Divider = ({ verticalMargin = 8 }) => {
    return <View style={[styles.line, { marginVertical: verticalMargin }]}/>;
};
const styles = StyleSheet.create({
    line: {
        height: 1,
        width: '100%',
        backgroundColor: colors.borderLight,
    },
});
