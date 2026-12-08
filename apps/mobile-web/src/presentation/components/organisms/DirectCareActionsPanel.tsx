import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MapPin, PhoneCall } from 'lucide-react-native';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import { CardSurface, Typography } from '@/presentation/components/atoms';
import { SafetyActionButton } from '@/presentation/components/molecules';

interface DirectCareActionsPanelProps {
  onNeedToTalk: () => void;
  onAccompanyRoute: () => void;
}

export const DirectCareActionsPanel: React.FC<DirectCareActionsPanelProps> = ({
  onNeedToTalk,
  onAccompanyRoute,
}) => {
  return (
    <CardSurface radius="card" padding={spacing.lg} style={styles.card}>
      <Typography variant="h2" color={colors.nightSlate}>
        Cuidado Directo con Mamá Elena
      </Typography>
      <View style={styles.stack}>
        <SafetyActionButton
          title="📞 Mamá, necesito hablar"
          subtitle="Envía aviso prioritario y abre canal directo con tu ubicación"
          tone="coral"
          icon={<PhoneCall size={22} color={colors.white} />}
          onPress={onNeedToTalk}
        />
        <SafetyActionButton
          title="📍 Mamá, voy por acá · Acompáñeme"
          subtitle="Comparte tu recorrido en tiempo real hasta llegar segura"
          tone="teal"
          icon={<MapPin size={22} color={colors.white} />}
          onPress={onAccompanyRoute}
        />
      </View>
    </CardSurface>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  stack: {
    gap: spacing.md,
  },
});
