import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MapPin, PhoneCall } from 'lucide-react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { SafetyActionButton } from '../molecules/SafetyActionButton.jsx';
export const DirectCareActionsPanel = ({ caregiverName = 'Mamá Elena', onNeedToTalk, onAccompanyRoute }) => {
    return (
        <CardSurface radius="card" padding={spacing.lg} style={styles.card}>
            <Typography variant="h2" color={colors.nightSlate}>
                Cuidado Directo con {caregiverName}
            </Typography>
      <View style={styles.stack}>
          <SafetyActionButton
              title="💬 Quiero hablar"
              subtitle="Avisa que quieres conversar y comparte tu ubicación"
              tone="coral"
              icon={<PhoneCall size={22} color={colors.white} />}
              onPress={onNeedToTalk}
          />
          <SafetyActionButton
              title="📍 Acompáñame en la ruta"
              subtitle="Comparte tu recorrido en tiempo real hasta llegar segura"
              tone="teal"
              icon={<MapPin size={22} color={colors.white} />}
              onPress={onAccompanyRoute}
          />
      </View>
    </CardSurface>);
};
const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
    },
    stack: {
        gap: spacing.md,
    },
});
