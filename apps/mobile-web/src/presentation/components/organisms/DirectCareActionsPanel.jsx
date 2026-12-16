import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { MapPin, PhoneCall } from 'lucide-react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { SafetyActionButton } from '../molecules/SafetyActionButton.jsx';

const CONFETTI_VECTORS = [
    { dx: -64, dy: -42, rot: '-28deg', emoji: '🎉' },
    { dx: 66, dy: -38, rot: '32deg', emoji: '🎊' },
    { dx: -48, dy: 44, rot: '-22deg', emoji: '🎊' },
    { dx: 54, dy: 46, rot: '26deg', emoji: '🎉' },
    { dx: 0, dy: -56, rot: '14deg', emoji: '🎉' },
    { dx: -14, dy: 52, rot: '-18deg', emoji: '🎊' },
];

function ensureConfettiStyles() {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.getElementById('kayra-care-confetti-fx')) return;

    const style = document.createElement('style');
    style.id = 'kayra-care-confetti-fx';
    style.textContent = `
    @keyframes kayraCareConfetti {
      0% {
        opacity: 0;
        transform: translate3d(0px, 0px, 0) scale(0.5) rotate(0deg);
      }
      22% {
        opacity: 1;
        transform: translate3d(calc(var(--dx) * 0.35), calc(var(--dy) * 0.35), 0) scale(1.18) rotate(calc(var(--rot) * 0.5));
      }
      100% {
        opacity: 0;
        transform: translate3d(var(--dx), var(--dy), 0) scale(0.85) rotate(var(--rot));
      }
    }
    .kayra-care-confetti-item {
      animation: kayraCareConfetti 780ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
  `;
    document.head.appendChild(style);
}

export const DirectCareActionsPanel = ({
                                           caregiverName = 'Mamá Elena',
                                           onNeedToTalk,
                                           onAccompanyRoute,
                                       }) => {
    const [burstId, setBurstId] = useState(null);
    const [confirmationText, setConfirmationText] = useState('');

    useEffect(() => {
        ensureConfettiStyles();
    }, []);

    const triggerAction = (type) => {
        ensureConfettiStyles();
        const id = `${Date.now()}-${Math.random()}`;
        setBurstId(id);

        if (type === 'need_to_talk') {
            setConfirmationText(`Listo: compartimos que quieres hablar y tu ubicación con ${caregiverName}.`);
            onNeedToTalk?.();
        } else {
            setConfirmationText(`Listo: compartimos tu recorrido en tiempo real con ${caregiverName}.`);
            onAccompanyRoute?.();
        }

        setTimeout(() => {
            setBurstId((prev) => (prev === id ? null : prev));
        }, 850);
    };

    return (
        <CardSurface radius="card" padding={spacing.lg} style={styles.card}>
            {burstId && Platform.OS === 'web' ? (
                <View pointerEvents="none" style={styles.overlay}>
                    {CONFETTI_VECTORS.map((vec, index) => (
                        <span
                            key={`${burstId}-${index}`}
                            className="kayra-care-confetti-item"
                            style={{
                                position: 'absolute',
                                left: `${42 + (index % 3) * 8}%`,
                                top: `${36 + (index % 2) * 18}%`,
                                fontSize: 22,
                                lineHeight: 1,
                                '--dx': `${vec.dx}px`,
                                '--dy': `${vec.dy}px`,
                                '--rot': vec.rot,
                                animationDelay: `${index * 45}ms`,
                            }}
                        >
              {vec.emoji}
            </span>
                    ))}
                </View>
            ) : null}

            <Typography variant="h2" color={colors.nightSlate}>
                Cuidado Directo con {caregiverName}
            </Typography>

            <View style={styles.stack}>
                <SafetyActionButton
                    title="💬 Quiero hablar"
                    subtitle="Avisa que quieres conversar y comparte tu ubicación"
                    tone="coral"
                    icon={<PhoneCall size={22} color={colors.white} />}
                    onPress={() => triggerAction('need_to_talk')}
                />
                <SafetyActionButton
                    title="📍 Acompáñame en la ruta"
                    subtitle="Comparte tu recorrido en tiempo real hasta llegar segura"
                    tone="teal"
                    icon={<MapPin size={22} color={colors.white} />}
                    onPress={() => triggerAction('accompany_route')}
                />
            </View>

            {confirmationText ? (
                <View style={styles.confirmBox}>
                    <Typography variant="captionBold" color={colors.primaryTeal}>
                        {confirmationText}
                    </Typography>
                </View>
            ) : null}
        </CardSurface>
    );
};

const styles = StyleSheet.create({
    card: {
        gap: spacing.md,
        overflow: 'hidden',
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99,
        elevation: 99,
    },
    stack: {
        gap: spacing.md,
    },
    confirmBox: {
        backgroundColor: colors.mintTint,
        borderRadius: radii.miniCard,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
    },
});