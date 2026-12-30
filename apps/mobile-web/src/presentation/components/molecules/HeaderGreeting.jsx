import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { AvatarCircle } from '../atoms/AvatarCircle.jsx';
import { Typography } from '../atoms/Typography.jsx';

export const HeaderGreeting = ({
                                   name,
                                   subtitle,
                                   initials,
                                   rightSlot,
                                   avatarBg = '#123C36',
                               }) => {
    return (
        <View style={styles.row}>
            <View style={styles.left}>
                <AvatarCircle initials={initials} size={42} bg={avatarBg} />
                <View style={styles.textWrap}>
                    <Typography variant="h2" color={colors.nightSlate} numberOfLines={1} style={styles.name}>
                        Hola, {name}
                    </Typography>
                    <Typography variant="caption" color={colors.mutedText} numberOfLines={1} style={styles.subtitle}>
                        {subtitle}
                    </Typography>
                </View>
            </View>
            {rightSlot ? <View style={styles.right}>{rightSlot}</View> : null}
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.xs,
        width: '100%',
    },
    left: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minWidth: 0,
    },
    textWrap: {
        flex: 1,
        minWidth: 0,
        gap: 1,
    },
    name: {
        fontSize: 19,
        lineHeight: 23,
        fontWeight: '700',
    },
    subtitle: {
        fontSize: 12,
        lineHeight: 15,
    },
    right: {
        flexShrink: 0,
    },
});