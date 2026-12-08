import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PhoneCall } from 'lucide-react-native';
import { kayraUseCases } from '@/application/kayraUseCases';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import { useKayraStore } from '@/infrastructure/storage/useKayraStore';
import { Button, CardSurface, Typography } from '@/presentation/components/atoms';
import { ConsentCheckboxRow } from '@/presentation/components/molecules';
import { DevicePairingCard } from '@/presentation/components/organisms';

export const CarrierIdentityScreen: React.FC = () => {
  const snapshot = useKayraStore((s) => s.snapshot);
  const updateConsent = useKayraStore((s) => s.updateConsent);
  const setBanner = useKayraStore((s) => s.setBanner);

  return (
    <View style={styles.root}>
      <DevicePairingCard
        uniqueId={snapshot.carrier.unique_id}
        ownerName={snapshot.carrier.full_name}
        deviceMac={snapshot.carrier.device_mac}
        pairedName={`${snapshot.caregiver.full_name} (${snapshot.caregiver.unique_id})`}
        onCopied={() =>
          setBanner({
            id: `copy-${Date.now()}`,
            tone: 'teal',
            title: 'ID copiado',
            message: `Comparte ${snapshot.carrier.unique_id} solo con tus familiares de confianza.`,
          })
        }
      />

      <CardSurface radius="card" padding={spacing.lg} style={styles.card}>
        <Typography variant="h2" color={colors.nightSlate}>
          Privacidad y Consentimiento LOPDP (Revocable)
        </Typography>
        <Typography variant="caption" color={colors.mutedText}>
          Ley Orgánica de Protección de Datos Personales · Puedes pausar o reactivar cada permiso al instante.
        </Typography>

        <ConsentCheckboxRow
          title="Compartir ubicación en tiempo real"
          description="Permite a Mamá Elena ver tu ruta segura y alertas Watchdog 60s."
          value={snapshot.consent.share_realtime_location}
          onChange={(val) => updateConsent({ share_realtime_location: val })}
        />

        <ConsentCheckboxRow
          title="Compartir pulso y bienestar KAWSAY"
          description="Permite alertas tempranas ante variaciones de descanso o check-ins."
          value={snapshot.consent.share_biometrics_and_kawsay}
          onChange={(val) => updateConsent({ share_biometrics_and_kawsay: val })}
        />
      </CardSurface>

      <Button
        label="Llamar a ECU 911"
        variant="coral"
        icon={<PhoneCall size={18} color={colors.white} />}
        onPress={kayraUseCases.callEcu911}
      />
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
});
