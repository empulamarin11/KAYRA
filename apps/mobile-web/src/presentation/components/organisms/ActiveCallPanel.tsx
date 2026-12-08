import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { MapPin, PhoneCall, PhoneOff } from 'lucide-react-native';
import { CareRequest } from '@/domain/models';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import {
  AvatarCircle,
  BadgePill,
  Button,
  CardSurface,
  Typography,
} from '@/presentation/components/atoms';

interface ActiveCallPanelProps {
  request: CareRequest | null;
  onEndCall: () => void;
  onEscalateEcu911: () => void;
}

export const ActiveCallPanel: React.FC<ActiveCallPanelProps> = ({
  request,
  onEndCall,
  onEscalateEcu911,
}) => {
  if (!request) return null;

  return (
    <Modal visible={Boolean(request)} transparent animationType="slide">
      <View style={styles.backdrop}>
        <CardSurface tone="surface" radius="feature" padding={spacing.xl} style={styles.card}>
          <View style={styles.center}>
            <AvatarCircle initials="C" size={68} bg={colors.primaryTeal} />
            <BadgePill label="Llamada Activa · Canal Directo KAYRA" tone="emerald" />
            <Typography variant="h1" color={colors.nightSlate} align="center">
              Conectada con Camila
            </Typography>
            <Typography variant="body" color={colors.mutedText} align="center">
              Motivo: {request.title}
            </Typography>
          </View>

          <CardSurface tone="mint" radius="miniCard" padding={spacing.md}>
            <View style={styles.locRow}>
              <MapPin size={18} color={colors.primaryTeal} />
              <View style={{ flex: 1 }}>
                <Typography variant="bodyBold" color={colors.nightSlate}>
                  {request.location_label}
                </Typography>
                <Typography variant="mono" color={colors.mutedText}>
                  GPS: {request.latitude.toFixed(4)}, {request.longitude.toFixed(4)}
                </Typography>
              </View>
            </View>
          </CardSurface>

          <View style={styles.actions}>
            <Button
              label="Finalizar llamada · Todo bien"
              variant="primary"
              icon={<PhoneOff size={18} color={colors.white} />}
              onPress={onEndCall}
            />
            <Button
              label="Escalar a ECU 911"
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
  card: {
    width: '100%',
    maxWidth: 440,
    gap: spacing.lg,
  },
  center: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actions: {
    gap: spacing.sm,
  },
});
