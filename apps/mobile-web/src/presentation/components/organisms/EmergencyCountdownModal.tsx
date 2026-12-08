import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { AlertOctagon, PhoneCall, ShieldCheck } from 'lucide-react-native';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import {
  BadgePill,
  Button,
  CardSurface,
  Typography,
} from '@/presentation/components/atoms';

interface EmergencyCountdownModalProps {
  visible: boolean;
  initialSeconds?: number;
  locationLabel: string;
  onCancelSafe: () => void;
  onEscalateEcu911: () => void;
}

export const EmergencyCountdownModal: React.FC<EmergencyCountdownModalProps> = ({
  visible,
  initialSeconds = 25,
  locationLabel,
  onCancelSafe,
  onEscalateEcu911,
}) => {
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    if (!visible) {
      setSeconds(initialSeconds);
      return;
    }
    setSeconds(initialSeconds);
    const timer = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onEscalateEcu911();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, initialSeconds, onEscalateEcu911]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <CardSurface tone="coral" radius="feature" padding={spacing.xl} style={styles.modalCard}>
          <View style={styles.center}>
            <View style={styles.iconCircle}>
              <AlertOctagon size={34} color={colors.white} />
            </View>
            <BadgePill label="Sensor MPU-6050 · 3.2G" tone="coral" />
            <Typography variant="h1" color={colors.nightSlate} align="center">
              ¿Tuviste una caída?
            </Typography>
            <Typography variant="body" color={colors.mutedText} align="center">
              Ubicación detectada: {locationLabel}
            </Typography>
            <Typography variant="display" color={colors.empathyCoral} align="center">
              {seconds}s
            </Typography>
            <Typography variant="caption" color={colors.mutedText} align="center">
              Si no cancelas antes de 0s, enviaremos alerta automática a Mamá Elena y ECU 911.
            </Typography>
          </View>

          <View style={styles.actions}>
            <Button
              label="Estoy bien · Cancelar alerta"
              variant="emerald"
              icon={<ShieldCheck size={18} color={colors.white} />}
              onPress={onCancelSafe}
            />
            <Button
              label="Llamar a ECU 911 ahora"
              variant="coral"
              icon={<PhoneCall size={18} color={colors.white} />}
              onPress={onEscalateEcu911}
            />
          </View>
        </CardSurface>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 41, 38, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    gap: spacing.lg,
  },
  center: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: radii.pill,
    backgroundColor: colors.empathyCoral,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  actions: {
    gap: spacing.sm,
  },
});
