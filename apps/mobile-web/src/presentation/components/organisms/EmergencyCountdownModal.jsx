import React, { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Check, PhoneCall } from 'lucide-react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { Button } from '../atoms/Button.jsx';
import { KayraLogo } from '../atoms/KayraLogo.jsx';
import { Typography } from '../atoms/Typography.jsx';

const TAMANO_ANILLO = 220;
const GROSOR_ANILLO = 16;
const RADIO = (TAMANO_ANILLO - GROSOR_ANILLO) / 2;
const PERIMETRO = 2 * Math.PI * RADIO;

/** Anillo que se vacía con los segundos que quedan (pantalla 12 del Figma). */
const AnilloCuentaRegresiva = ({ segundos, total }) => {
    const progreso = total > 0 ? segundos / total : 0;
    return (<View style={styles.anillo} accessibilityRole="timer" accessibilityLabel={`Quedan ${segundos} segundos`} accessibilityLiveRegion="polite">
      <Svg width={TAMANO_ANILLO} height={TAMANO_ANILLO}>
        <Circle cx={TAMANO_ANILLO / 2} cy={TAMANO_ANILLO / 2} r={RADIO} stroke={colors.coralTint} strokeWidth={GROSOR_ANILLO} fill={colors.white}/>
        <Circle cx={TAMANO_ANILLO / 2} cy={TAMANO_ANILLO / 2} r={RADIO} stroke={colors.empathyCoral} strokeWidth={GROSOR_ANILLO} fill="none" strokeLinecap="round" strokeDasharray={`${PERIMETRO} ${PERIMETRO}`} strokeDashoffset={PERIMETRO * (1 - progreso)} transform={`rotate(-90 ${TAMANO_ANILLO / 2} ${TAMANO_ANILLO / 2})`}/>
      </Svg>
      <View style={styles.anilloTexto} pointerEvents="none">
        <Typography variant="display" color={colors.empathyCoral} align="center" style={styles.numero}>
          {segundos}
        </Typography>
        <Typography variant="bodyBold" color={colors.empathyCoral} align="center">
          segundos
        </Typography>
      </View>
    </View>);
};

/**
 * Pantalla 12 · Caída detectada (Integrante 2). Cinco elementos, para que se entienda en un susto:
 * la marca KAYRA, la pregunta, el anillo con los segundos, "Estoy bien" y "Pedir ayuda ahora".
 * La cuenta se mide con la hora de fin, no sumando ticks, para que no se atrase si el teléfono
 * suspende la app ni se reinicie si la pantalla se redibuja.
 */
export const EmergencyCountdownModal = ({ visible, initialSeconds = 25, nombre, onCancelSafe, onEscalateEcu911 }) => {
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
    return (<Modal visible={visible} animationType="fade" onRequestClose={onCancelSafe}>
      <SafeAreaView style={styles.fondo}>
        <View style={styles.pantalla}>
        <View style={styles.cabecera}>
          <View style={styles.marca} accessibilityRole="header" accessibilityLabel="KAYRA">
            <KayraLogo size={36}/>
            <Typography variant="bodyBold" color={colors.primaryTeal}>KAYRA</Typography>
          </View>
          <Typography variant="h1" color={colors.nightSlate} align="center">
            {nombre ? `¿Estás bien, ${nombre}?` : '¿Estás bien?'}
          </Typography>
          <Typography variant="body" color={colors.mutedText} align="center">
            Tu pulsera detectó una posible caída. Si no respondes, llamaremos al ECU 911.
          </Typography>
        </View>

        <AnilloCuentaRegresiva segundos={seconds} total={initialSeconds}/>

        <View style={styles.acciones}>
          <Button label="Estoy bien" variant="primary" icon={<Check size={20} color={colors.white}/>} onPress={onCancelSafe}/>
          <Button label="Pedir ayuda ahora" variant="coral" icon={<PhoneCall size={18} color={colors.white}/>} onPress={onEscalateEcu911}/>
        </View>
        </View>
      </SafeAreaView>
    </Modal>);
};
const styles = StyleSheet.create({
    fondo: {
        flex: 1,
        backgroundColor: colors.mintTint,
    },
    pantalla: {
        flex: 1,
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xl,
    },
    cabecera: {
        width: '100%',
        maxWidth: 440,
        gap: spacing.sm,
        marginTop: spacing.xl,
    },
    marca: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        marginBottom: spacing.md,
    },
    anillo: {
        width: TAMANO_ANILLO,
        height: TAMANO_ANILLO,
        alignItems: 'center',
        justifyContent: 'center',
    },
    anilloTexto: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
    numero: {
        fontSize: 72,
        lineHeight: 80,
    },
    acciones: {
        width: '100%',
        maxWidth: 440,
        gap: spacing.sm,
    },
});
