import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Link2, Phone, PhoneCall } from 'lucide-react-native';
import { kayraUseCases } from '@/application/kayraUseCases';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import { useKayraStore } from '@/infrastructure/storage/useKayraStore';
import {
  Button,
  CardSurface,
  InputField,
  Typography,
} from '@/presentation/components/atoms';
import { DevicePairingCard } from '@/presentation/components/organisms';

export const CaregiverLinkScreen: React.FC = () => {
  const snapshot = useKayraStore((s) => s.snapshot);
  const linkDeviceIds = useKayraStore((s) => s.linkDeviceIds);
  const setBanner = useKayraStore((s) => s.setBanner);

  const [newCarrierId, setNewCarrierId] = useState(snapshot.carrier.unique_id);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleLink = async () => {
    const res = await linkDeviceIds(newCarrierId, snapshot.caregiver.unique_id);
    setFeedback(res.message);
    setBanner({
      id: `link-${Date.now()}`,
      tone: res.ok ? 'emerald' : 'amber',
      title: res.ok ? 'Vinculación LOPDP confirmada' : 'Verifica el formato de ID',
      message: res.message,
    });
  };

  return (
    <View style={styles.root}>
      <DevicePairingCard
        uniqueId={snapshot.carrier.unique_id}
        ownerName={snapshot.carrier.full_name}
        deviceMac={snapshot.carrier.device_mac}
        pairedName={`${snapshot.caregiver.full_name} (${snapshot.caregiver.unique_id})`}
      />

      <CardSurface radius="card" padding={spacing.lg} style={styles.card}>
        <View style={styles.titleRow}>
          <Link2 size={20} color={colors.primaryTeal} />
          <Typography variant="h2" color={colors.nightSlate}>
            Vincular nuevo ID bajo Consentimiento LOPDP
          </Typography>
        </View>
        <Typography variant="caption" color={colors.mutedText}>
          Ingresa el código RKY-XXXX de otra pulsera familiar con consentimiento activo para añadirla a tu consola.
        </Typography>

        <InputField
          label="Código de Pulsera RIKUY (ej. RKY-7429)"
          value={newCarrierId}
          onChangeText={setNewCarrierId}
          autoCapitalize="characters"
        />

        {feedback ? (
          <Typography variant="caption" color={colors.primaryTeal}>
            {feedback}
          </Typography>
        ) : null}

        <Button
          label="Vincular ID con Consentimiento LOPDP"
          variant="primary"
          onPress={handleLink}
        />
      </CardSurface>

      <CardSurface tone="surface" radius="card" padding={spacing.lg} style={styles.card}>
        <Typography variant="h2" color={colors.nightSlate}>
          Canales de Emergencia y Apoyo (Ecuador)
        </Typography>
        <View style={styles.emergencyRow}>
          <Button
            label="Llamar a ECU 911"
            variant="coral"
            icon={<PhoneCall size={18} color={colors.white} />}
            onPress={kayraUseCases.callEcu911}
            style={{ flex: 1 }}
          />
          <Button
            label="Línea 171 (Op. 6)"
            variant="amber"
            icon={<Phone size={18} color={colors.nightSlate} />}
            onPress={kayraUseCases.callLinea171Op6}
            style={{ flex: 1 }}
          />
        </View>
      </CardSurface>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg,
  },
  card: {
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  emergencyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
