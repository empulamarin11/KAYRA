import React, { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { AlertOctagon, PhoneCall, ShieldCheck } from 'lucide-react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { Button } from '../atoms/Button.jsx';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
/**
 * Cuenta regresiva tras una posible caída. Se mide con la hora de fin, no sumando ticks, para
 * que no se atrase si el teléfono suspende la app ni se reinicie si la pantalla se redibuja.
 */
export const EmergencyCountdownModal = ({ visible, initialSeconds = 25, locationLabel, onCancelSafe, onEscalateEcu911, }) => {
    const [seconds, setSeconds] = useState(initialSeconds);
    const escalateRef = useRef(onEscalateEcu911);
    useEffect(() => {
        escalateRef.current = onEscalateEcu911;
    }, [onEscalateEcu911]);
    useEffect(() => {
        if (!visible)
            return undefined;
        setSeconds(initialSeconds);
        const endsAt = Date.now() + initialSeconds * 1000;
        const timer = setInterval(() => {
            const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
            setSeconds(left);
            if (left === 0) {
                clearInterval(timer);
                escalateRef.current();
            }
        }, 250);
        return () => clearInterval(timer);
    }, [visible, initialSeconds]);
    return (<Modal visible={visible} transparent animationType="fade" onRequestClose={onCancelSafe}>
      <View style={styles.backdrop}>
        <CardSurface tone="coral" radius="feature" padding={spacing.xl} style={styles.modalCard}>
          <View style={styles.center}>
            <View style={styles.iconCircle}>
              <AlertOctagon size={34} color={colors.white}/>
            </View>
            <BadgePill label="Alerta de la pulsera" tone="coral" style={{ alignSelf: 'center' }}/>
            <Typography variant="h1" color={colors.nightSlate} align="center">
              ¿Tuviste una caída?
            </Typography>
            <Typography variant="body" color={colors.mutedText} align="center">
              Última ubicación: {locationLabel}
            </Typography>
            <Typography variant="display" color={colors.empathyCoral} align="center" accessibilityLabel={`Quedan ${seconds} segundos`}>
              {seconds}s
            </Typography>
            <Typography variant="caption" color={colors.mutedText} align="center">
              Si no respondes, al llegar a 0 abriremos la llamada a ECU 911.
            </Typography>
          </View>

          <View style={styles.actions}>
            <Button label="Estoy bien · Cancelar alerta" variant="emerald" icon={<ShieldCheck size={18} color={colors.white}/>} onPress={onCancelSafe}/>
            <Button label="Llamar a ECU 911 ahora" variant="coral" icon={<PhoneCall size={18} color={colors.white}/>} onPress={onEscalateEcu911}/>
          </View>
        </CardSurface>
      </View>
    </Modal>);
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
