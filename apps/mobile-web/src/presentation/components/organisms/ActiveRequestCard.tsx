import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MapPin, PhoneCall, CheckCircle2 } from 'lucide-react-native';
import { CareRequest } from '@/domain/models';
import { colors, spacing } from '@/infrastructure/theme/tokens';
import {
  BadgePill,
  Button,
  CardSurface,
  Typography,
} from '@/presentation/components/atoms';

interface ActiveRequestCardProps {
  request: CareRequest;
  onAcceptCall: () => void;
  onComplete: () => void;
}

export const ActiveRequestCard: React.FC<ActiveRequestCardProps> = ({
  request,
  onAcceptCall,
  onComplete,
}) => {
  const isUrgent = request.request_type === 'need_to_talk';

  return (
    <CardSurface
      tone={isUrgent ? 'coral' : 'mint'}
      radius="card"
      padding={spacing.lg}
      style={styles.card}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Typography variant="h2" color={colors.nightSlate}>
            {request.title}
          </Typography>
          <Typography variant="caption" color={colors.mutedText}>
            {request.location_label} · {new Date(request.created_at).toLocaleTimeString()}
          </Typography>
        </View>
        <BadgePill
          label={request.status === 'pending' ? 'Prioritaria' : request.status}
          tone={isUrgent ? 'coral' : 'teal'}
        />
      </View>

      <Typography variant="body" color={colors.nightSlate}>
        {request.message}
      </Typography>

      <View style={styles.coordsRow}>
        <MapPin size={14} color={colors.primaryTeal} />
        <Typography variant="mono" color={colors.mutedText}>
          {request.latitude.toFixed(4)}, {request.longitude.toFixed(4)}
        </Typography>
      </View>

      <View style={styles.actions}>
        {isUrgent ? (
          <Button
            label="Abrir llamada con ubicación"
            variant="coral"
            icon={<PhoneCall size={18} color={colors.white} />}
            onPress={onAcceptCall}
            style={{ flex: 1 }}
          />
        ) : (
          <Button
            label="Acompañar ruta en vivo"
            variant="primary"
            icon={<MapPin size={18} color={colors.white} />}
            onPress={onAcceptCall}
            style={{ flex: 1 }}
          />
        )}
        {request.status !== 'completed' ? (
          <Button
            label="Marcar atendida"
            variant="outline"
            icon={<CheckCircle2 size={18} color={colors.primaryTeal} />}
            onPress={onComplete}
            fullWidth={false}
          />
        ) : null}
      </View>
    </CardSurface>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  coordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
