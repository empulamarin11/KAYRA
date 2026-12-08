import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Activity, AlertTriangle, Radio, RotateCcw, WifiOff, X } from 'lucide-react-native';
import { colors, radii, spacing } from '@/infrastructure/theme/tokens';
import { useKayraStore } from '@/infrastructure/storage/useKayraStore';
import {
  BadgePill,
  Button,
  CardSurface,
  Typography,
} from '@/presentation/components/atoms';

export const IoTSimulatorDrawer: React.FC = () => {
  const open = useKayraStore((s) => s.simulatorDrawerOpen);
  const setOpen = useKayraStore((s) => s.setSimulatorDrawerOpen);
  const simulateFall = useKayraStore((s) => s.simulateFallDetection);
  const simulateDangerZone = useKayraStore((s) => s.simulateDangerZoneEntry);
  const simulateWatchdogLost = useKayraStore((s) => s.simulateWatchdogSignalLost);
  const simulate48hDeviation = useKayraStore((s) => s.simulateKawsay48hDeviation);
  const resetDemo = useKayraStore((s) => s.resetDemoState);
  const backendOnline = useKayraStore((s) => s.backendOnline);
  const wsConnected = useKayraStore((s) => s.wsConnected);

  return (
    <Modal visible={open} transparent animationType="slide">
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={() => setOpen(false)} />
        <View style={styles.drawer}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Typography variant="h2" color={colors.nightSlate}>
                ⚡ Simulador IoT ESP32-C3
              </Typography>
              <Typography variant="caption" color={colors.mutedText}>
                Dispara eventos de prueba sin hardware físico
              </Typography>
            </View>
            <Pressable onPress={() => setOpen(false)} style={styles.closeBtn}>
              <X size={20} color={colors.nightSlate} />
            </Pressable>
          </View>

          <View style={styles.statusRow}>
            <BadgePill
              label={backendOnline ? 'Backend Python Activo' : 'Modo Offline Local (Zustand/SQLite)'}
              tone={backendOnline ? 'emerald' : 'amber'}
            />
            <BadgePill
              label={wsConnected ? 'WebSocket Sync OK' : 'Sync Local'}
              tone={wsConnected ? 'teal' : 'neutral'}
            />
          </View>

          <CardSurface tone="coral" radius="miniCard" padding={spacing.md} style={styles.simItem}>
            <Typography variant="bodyBold" color={colors.nightSlate}>
              (a) Caída detectada · MPU-6050
            </Typography>
            <Typography variant="caption" color={colors.mutedText}>
              Simula impacto de 3.2G y abre modal Coral con cuenta regresiva de 25s.
            </Typography>
            <Button
              label="Disparar caída (25s)"
              variant="coral"
              icon={<AlertTriangle size={16} color={colors.white} />}
              onPress={simulateFall}
            />
          </CardSurface>

          <CardSurface tone="amber" radius="miniCard" padding={spacing.md} style={styles.simItem}>
            <Typography variant="bodyBold" color={colors.nightSlate}>
              (b) Entrada a sector peligroso
            </Typography>
            <Typography variant="caption" color={colors.mutedText}>
              Mueve ubicación al Corredor Av. Occidental y refuerza pulso/mapa.
            </Typography>
            <Button
              label="Simular sector de precaución"
              variant="amber"
              icon={<Radio size={16} color={colors.nightSlate} />}
              onPress={simulateDangerZone}
            />
          </CardSurface>

          <CardSurface tone="amber" radius="miniCard" padding={spacing.md} style={styles.simItem}>
            <Typography variant="bodyBold" color={colors.nightSlate}>
              (c) Corte de señal · Watchdog 60s
            </Typography>
            <Typography variant="caption" color={colors.mutedText}>
              Activa barra ámbar con última ubicación y respaldo SMS automático.
            </Typography>
            <Button
              label="Cortar señal Watchdog 60s"
              variant="outline"
              icon={<WifiOff size={16} color={colors.primaryTeal} />}
              onPress={simulateWatchdogLost}
            />
          </CardSurface>

          <CardSurface tone="mint" radius="miniCard" padding={spacing.md} style={styles.simItem}>
            <Typography variant="bodyBold" color={colors.nightSlate}>
              (d) Desviación KAWSAY 48h
            </Typography>
            <Typography variant="caption" color={colors.mutedText}>
              Simula insomnio (3.8h) + aislamiento vía vector NumPy y sugiere Línea 171 Op. 6.
            </Typography>
            <Button
              label="Disparar desviación 48h"
              variant="primary"
              icon={<Activity size={16} color={colors.white} />}
              onPress={simulate48hDeviation}
            />
          </CardSurface>

          <Button
            label="Reiniciar estado demo"
            variant="ghost"
            icon={<RotateCcw size={16} color={colors.primaryTeal} />}
            onPress={resetDemo}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(11, 41, 38, 0.5)',
  },
  dismissArea: {
    flex: 1,
  },
  drawer: {
    width: '90%',
    maxWidth: 380,
    backgroundColor: colors.canvasBg,
    padding: spacing.lg,
    gap: spacing.md,
    borderTopLeftRadius: radii.feature,
    borderBottomLeftRadius: radii.feature,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  closeBtn: {
    padding: 8,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  simItem: {
    gap: spacing.xs,
  },
});
