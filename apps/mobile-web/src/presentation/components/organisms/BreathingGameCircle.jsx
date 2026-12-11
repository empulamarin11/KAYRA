import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Wind } from 'lucide-react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { Button } from '../atoms/Button.jsx';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
/**
 * Guided breathing minigame: Inhala 4s · Exhala 6s.
 * Grants +40 CalmPoints and unlocks "Maestro del Respiro".
 */
export const BreathingGameCircle = ({ onCompleteSession, }) => {
    const [phase, setPhase] = useState('idle');
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [cycle, setCycle] = useState(0);
    const scaleAnim = useRef(new Animated.Value(0.75)).current;
    useEffect(() => {
        if (phase === 'idle' || phase === 'done')
            return;
        Animated.timing(scaleAnim, {
            toValue: phase === 'inhale' ? 1.15 : 0.72,
            duration: phase === 'inhale' ? 4000 : 6000,
            useNativeDriver: true,
        }).start();
        const interval = setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev > 1)
                    return prev - 1;
                if (phase === 'inhale') {
                    setPhase('exhale');
                    return 6;
                }
                // Completed one 4s+6s cycle (2 cycles for quick interactive demo)
                if (cycle + 1 >= 2) {
                    setPhase('done');
                    onCompleteSession();
                    return 0;
                }
                setCycle((c) => c + 1);
                setPhase('inhale');
                return 4;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, [phase, cycle, scaleAnim, onCompleteSession]);
    const startSession = () => {
        setCycle(0);
        setPhase('inhale');
        setSecondsLeft(4);
    };
    const phaseLabel = phase === 'idle'
        ? 'Listo para respirar'
        : phase === 'inhale'
            ? `Inhala suave · ${secondsLeft}s`
            : phase === 'exhale'
                ? `Exhala lento · ${secondsLeft}s`
                : '¡Sesión completada! +40 pts ✨';
    return (<CardSurface tone="mint" radius="feature" padding={spacing.lg} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Wind size={20} color={colors.primaryTeal}/>
          <Typography variant="h2" color={colors.nightSlate}>
            Respiración Guiada KAWSAY
          </Typography>
        </View>
        <BadgePill label="+40 pts · 4s / 6s" tone="emerald"/>
      </View>

      <Typography variant="caption" color={colors.mutedText}>
        Completa 2 ciclos (Inhala 4s · Exhala 6s) para ganar +40 Puntos de Calma e iluminar &quot;Maestro del Respiro&quot;.
      </Typography>

      <View style={styles.stage}>
        <Animated.View style={[
            styles.outerCircle,
            {
                transform: [{ scale: scaleAnim }],
                backgroundColor: phase === 'exhale' ? '#A7F3D0' : '#99F6E4',
            },
        ]}>
          <View style={styles.innerCircle}>
            <Typography variant="h3" color={colors.white} align="center">
              {phase === 'inhale'
            ? 'Inhala\n4s'
            : phase === 'exhale'
                ? 'Exhala\n6s'
                : phase === 'done'
                    ? '✨\n+40 pts'
                    : 'Calma'}
            </Typography>
          </View>
        </Animated.View>
      </View>

      <Typography variant="bodyBold" color={colors.primaryTeal} align="center">
        {phaseLabel}
      </Typography>

      <Button label={phase === 'inhale' || phase === 'exhale'
            ? `Respirando (Ciclo ${cycle + 1}/2)...`
            : phase === 'done'
                ? 'Repetir sesión (+40 pts)'
                : 'Iniciar respiración 4s · 6s'} variant={phase === 'done' ? 'emerald' : 'primary'} disabled={phase === 'inhale' || phase === 'exhale'} onPress={startSession}/>
    </CardSurface>);
};
const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },
    titleWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    stage: {
        height: 170,
        alignItems: 'center',
        justifyContent: 'center',
    },
    outerCircle: {
        width: 124,
        height: 124,
        borderRadius: radii.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    innerCircle: {
        width: 84,
        height: 84,
        borderRadius: radii.pill,
        backgroundColor: colors.primaryTeal,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
