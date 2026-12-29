import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Mic, Square } from 'lucide-react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BadgePill } from '../../components/atoms/BadgePill.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { HeaderGreeting } from '../../components/molecules/HeaderGreeting.jsx';

const FRASES_DIARIAS = [
    'Hoy es un buen día para ir con calma, un paso a la vez. ✨',
    'No tienes que poder con todo hoy; respirar también es avanzar. 💚',
    'Tu ritmo es suficiente. Tómate este momento para ti. 🌿',
    'Está bien pedir un respiro. Aquí tienes un espacio tranquilo. ✨',
    'Cada pequeño paso cuenta, incluso en los días pesados. 💚',
];

export const CarrierTodayScreen = () => {
    const router = useRouter();

    const currentUser = useKayraStore(
        (s) => s.currentUser || s.user || s.activeUser || null
    );
    const snapshot = useKayraStore((s) => s.snapshot);
    const submitEmotionCheckIn = useKayraStore((s) => s.submitEmotionCheckIn);

    const [escuchando, setEscuchando] = useState(false);
    const [respuestaCorta, setRespuestaCorta] = useState('');

    const nombreUsuario = useMemo(() => {
        const crudo =
            currentUser?.first_name ||
            currentUser?.full_name ||
            currentUser?.username ||
            snapshot?.carrier?.full_name ||
            'Usuario';

        return crudo.trim().split(/\s+/)[0];
    }, [currentUser, snapshot]);
    const inicial = nombreUsuario.slice(0, 1).toUpperCase();
    const tieneVinculo = Boolean(snapshot?.caregiver?.full_name && snapshot?.caregiver?.id);
    const puntos = snapshot?.gamification?.calm_points ?? 0;

    const fraseDelDia = useMemo(() => {
        const idx = new Date().getDate() % FRASES_DIARIAS.length;
        return FRASES_DIARIAS[idx];
    }, []);

    const irAMiId = () => {
        try {
            router.push('/mi-id');
        } catch {
            // Ruta pendiente
        }
    };

    const alternarMicrofono = () => {
        if (!escuchando) {
            setRespuestaCorta('');
            setEscuchando(true);
            return;
        }

        setEscuchando(false);
        if (submitEmotionCheckIn) {
            submitEmotionCheckIn('voice_checkin');
        }
        setRespuestaCorta('Te escucho. Un abrazo grande para hoy 🫂');
    };

    return (
        <View style={styles.root}>
            {/* Encabezado */}
            <View style={styles.header}>
                <Pressable onPress={irAMiId} style={styles.headerLeft}>
                    <HeaderGreeting
                        name={nombreUsuario}
                        subtitle={tieneVinculo ? '● En tu círculo' : '○ Sin vínculo aún'}
                        initials={inicial}
                    />
                </Pressable>

                <BadgePill label={`✨ ${puntos} pts`} tone="amber" />
            </View>

            {/* Centro: solo pregunta + micrófono con halo orgánico */}
            <View style={styles.centerBlock}>
                <Typography variant="display" color={colors.textPrimary} style={styles.question}>
                    ¿Cómo te sientes hoy?
                </Typography>

                <Pressable
                    onPress={alternarMicrofono}
                    accessibilityRole="button"
                    accessibilityLabel={escuchando ? 'Detener grabación' : 'Grabar audio'}
                    style={({ pressed }) => [styles.haloWrap, pressed && styles.pressed]}
                >
                    <View style={[styles.haloOuter, escuchando && styles.haloActiveOuter]} />
                    <View style={[styles.haloMid, escuchando && styles.haloActiveMid]} />
                    <View style={[styles.haloInner, escuchando && styles.haloActiveInner]} />

                    <View style={[styles.micBtn, escuchando && styles.micBtnRecording]}>
                        {escuchando ? (
                            <Square size={30} color={colors.white} fill={colors.white} />
                        ) : (
                            <Mic size={40} color={colors.white} strokeWidth={2.2} />
                        )}
                    </View>
                </Pressable>

                {respuestaCorta ? (
                    <Typography variant="body" color={colors.primaryTeal} style={styles.reply}>
                        {respuestaCorta}
                    </Typography>
                ) : null}
            </View>

            {/* Pie: frase diaria limpia, sin tarjeta */}
            <View style={styles.footer}>
                <Typography variant="body" color={colors.textPrimary} style={styles.quote}>
                    {fraseDelDia}
                </Typography>
                <Typography variant="caption" color={colors.textSecondary} style={styles.brand}>
                    KAYRA · Tu espacio seguro
                </Typography>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        justifyContent: 'space-between',
        paddingVertical: spacing.md,
        gap: spacing.xl,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
    headerLeft: { flex: 1 },
    centerBlock: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xl,
    },
    question: {
        fontSize: 28,
        lineHeight: 34,
        textAlign: 'center',
        fontWeight: '700',
    },
    haloWrap: {
        width: 264,
        height: 264,
        alignItems: 'center',
        justifyContent: 'center',
    },
    haloOuter: {
        position: 'absolute',
        width: 256,
        height: 256,
        borderRadius: 112,
        backgroundColor: 'rgba(15, 118, 110, 0.08)',
        transform: [{ rotate: '12deg' }],
    },
    haloMid: {
        position: 'absolute',
        width: 204,
        height: 204,
        borderRadius: 88,
        backgroundColor: 'rgba(15, 118, 110, 0.14)',
        transform: [{ rotate: '-18deg' }],
    },
    haloInner: {
        position: 'absolute',
        width: 154,
        height: 154,
        borderRadius: 68,
        backgroundColor: 'rgba(15, 118, 110, 0.22)',
        transform: [{ rotate: '8deg' }],
    },
    haloActiveOuter: { backgroundColor: 'rgba(180, 83, 75, 0.10)' },
    haloActiveMid: { backgroundColor: 'rgba(180, 83, 75, 0.18)' },
    haloActiveInner: { backgroundColor: 'rgba(180, 83, 75, 0.28)' },
    micBtn: {
        width: 104,
        height: 104,
        borderRadius: radii.pill,
        backgroundColor: colors.primaryTeal,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.primaryTeal,
        shadowOpacity: 0.28,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 10 },
        elevation: 6,
    },
    micBtnRecording: { backgroundColor: '#B4534B' },
    pressed: { transform: [{ scale: 0.96 }] },
    reply: {
        textAlign: 'center',
        paddingHorizontal: spacing.lg,
        fontWeight: '600',
    },
    footer: {
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        gap: spacing.xs,
    },
    quote: {
        textAlign: 'center',
        fontSize: 16,
        lineHeight: 22,
    },
    brand: {
        textAlign: 'center',
        opacity: 0.75,
    },
});