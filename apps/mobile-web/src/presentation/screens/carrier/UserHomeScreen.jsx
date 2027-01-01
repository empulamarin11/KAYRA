import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { Bell, ChevronRight, Mic, Square, X } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { PerfilBienestarApiRepository } from '../../../infrastructure/api/PerfilBienestarApiRepository.js';
import { BadgePill } from '../../components/atoms/BadgePill.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { HeaderGreeting } from '../../components/molecules/HeaderGreeting.jsx';
import { EmotionGestureOverlay } from '../../components/organisms/EmotionGestureOverlay.jsx';
import { pausarWakeWordPorGrabacion } from '../../hooks/useWakeWordOkeyKayra.js';

const FRASES_DIARIAS = [
    'Hoy es un buen día para ir con calma, un paso a la vez. ✨',
    'No tienes que poder con todo hoy; respirar también es avanzar. 💚',
    'Tu ritmo es suficiente. Tómate este momento para ti. 🌿',
    'Está bien pedir un respiro. Aquí tienes un espacio tranquilo. ✨',
    'Cada pequeño paso cuenta, incluso en los días pesados. 💚',
];

const COLOR_SIN_VINCULO = colors.empathyCoral || '#B4534B';
const COLOR_VINCULADO = colors.amberGold || '#D97706';
const VERDE_OSCURO = '#0B4F4A';
const API_BASE_DEFAULT = 'http://localhost:8000';

const FondoTopograficoKayra = () => (
    <View pointerEvents="none" style={styles.topoLayer}>
        <Svg viewBox="0 0 390 844" style={styles.topoSvg} preserveAspectRatio="none">
            <Path d="M175 -24 C218 68, 290 120, 420 156" fill="none" stroke="rgba(15, 118, 110, 0.25)" strokeWidth="1.6" />
            <Path d="M218 -24 C254 52, 316 94, 420 122" fill="none" stroke="rgba(15, 118, 110, 0.22)" strokeWidth="1.45" />
            <Path d="M262 -24 C290 34, 342 66, 420 88" fill="none" stroke="rgba(15, 118, 110, 0.19)" strokeWidth="1.35" />
            <Path d="M304 -24 C326 18, 368 42, 420 58" fill="none" stroke="rgba(15, 118, 110, 0.16)" strokeWidth="1.2" />

            <Path d="M-36 160 C24 176, 62 224, 54 295 C46 355, 8 396, -36 426" fill="none" stroke="rgba(15, 118, 110, 0.18)" strokeWidth="1.35" />
            <Path d="M-36 196 C6 208, 34 244, 28 298 C22 342, -4 372, -36 396" fill="none" stroke="rgba(15, 118, 110, 0.15)" strokeWidth="1.2" />

            <Path d="M-36 555 C52 548, 134 602, 162 710 C180 778, 152 828, 105 860" fill="none" stroke="rgba(15, 118, 110, 0.25)" strokeWidth="1.6" />
            <Path d="M-36 598 C36 592, 104 636, 128 726 C144 784, 120 828, 78 860" fill="none" stroke="rgba(15, 118, 110, 0.22)" strokeWidth="1.45" />
            <Path d="M-36 642 C20 638, 76 672, 96 746 C110 796, 90 832, 54 860" fill="none" stroke="rgba(15, 118, 110, 0.19)" strokeWidth="1.3" />
            <Path d="M-36 688 C8 684, 52 712, 68 770 C78 810, 62 838, 32 860" fill="none" stroke="rgba(15, 118, 110, 0.16)" strokeWidth="1.15" />
            <Path d="M175 860 C252 814, 336 816, 424 788" fill="none" stroke="rgba(15, 118, 110, 0.20)" strokeWidth="1.35" />
        </Svg>
    </View>
);

const HaloOrganico = ({ escuchando }) => {
    const outerScale = useRef(new Animated.Value(1)).current;
    const midScale = useRef(new Animated.Value(1)).current;
    const innerScale = useRef(new Animated.Value(1)).current;

    const ripple1 = useRef(new Animated.Value(0)).current;
    const ripple2 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const duracionBase = escuchando ? 900 : 2800;

        const crearLoop = (animValue, targetScale, factor) =>
            Animated.loop(
                Animated.sequence([
                    Animated.timing(animValue, {
                        toValue: targetScale,
                        duration: duracionBase * factor,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: false,
                    }),
                    Animated.timing(animValue, {
                        toValue: 1,
                        duration: duracionBase * factor,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: false,
                    }),
                ])
            );

        const crearOnda = (animValue, delayMs) => {
            animValue.setValue(0);
            return Animated.loop(
                Animated.sequence([
                    Animated.delay(delayMs),
                    Animated.timing(animValue, {
                        toValue: 1,
                        duration: escuchando ? 1400 : 2600,
                        easing: Easing.out(Easing.ease),
                        useNativeDriver: false,
                    }),
                ])
            );
        };

        const loopOuter = crearLoop(outerScale, escuchando ? 1.12 : 1.06, 1);
        const loopMid = crearLoop(midScale, escuchando ? 1.08 : 1.045, 0.85);
        const loopInner = crearLoop(innerScale, escuchando ? 1.05 : 1.03, 0.72);
        const loopRipple1 = crearOnda(ripple1, 0);
        const loopRipple2 = crearOnda(ripple2, escuchando ? 700 : 1300);

        loopOuter.start();
        loopMid.start();
        loopInner.start();
        loopRipple1.start();
        loopRipple2.start();

        return () => {
            loopOuter.stop();
            loopMid.stop();
            loopInner.stop();
            loopRipple1.stop();
            loopRipple2.stop();
        };
    }, [escuchando, outerScale, midScale, innerScale, ripple1, ripple2]);

    const fillOuter = escuchando ? 'rgba(180, 83, 75, 0.11)' : 'rgba(15, 118, 110, 0.09)';
    const fillMid = escuchando ? 'rgba(180, 83, 75, 0.18)' : 'rgba(15, 118, 110, 0.16)';
    const fillInner = escuchando ? 'rgba(180, 83, 75, 0.26)' : 'rgba(15, 118, 110, 0.24)';
    const borderColorOnda = escuchando ? '#B4534B' : '#0F766E';

    const ripple1Style = {
        transform: [
            {
                scale: ripple1.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.95],
                }),
            },
        ],
        opacity: ripple1.interpolate({
            inputRange: [0, 0.2, 1],
            outputRange: [0, 0.48, 0],
        }),
        borderColor: borderColorOnda,
    };

    const ripple2Style = {
        transform: [
            {
                scale: ripple2.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.95],
                }),
            },
        ],
        opacity: ripple2.interpolate({
            inputRange: [0, 0.2, 1],
            outputRange: [0, 0.42, 0],
        }),
        borderColor: borderColorOnda,
    };

    return (
        <View pointerEvents="none" style={styles.haloSvgWrap}>
            <Animated.View style={[styles.haloLayer, { transform: [{ scale: outerScale }] }]}>
                <Svg width={296} height={296} viewBox="0 0 276 276">
                    <Path d="M138 14 C166 14, 186 34, 210 42 C236 51, 259 68, 260 98 C261 125, 248 148, 245 174 C242 203, 229 229, 202 240 C177 250, 161 263, 138 263 C114 263, 96 248, 71 239 C45 229, 27 207, 23 179 C19 152, 13 130, 18 102 C23 73, 45 55, 69 42 C92 29, 111 14, 138 14 Z" fill={fillOuter} />
                </Svg>
            </Animated.View>

            <Animated.View style={[styles.haloLayer, { transform: [{ scale: midScale }] }]}>
                <Svg width={296} height={296} viewBox="0 0 276 276">
                    <Path d="M138 42 C160 42, 177 57, 197 65 C218 73, 234 90, 234 114 C234 136, 224 154, 221 175 C218 198, 205 216, 184 224 C164 232, 154 239, 138 239 C120 239, 106 227, 87 219 C67 211, 53 194, 50 172 C47 151, 44 133, 48 112 C52 90, 69 75, 88 64 C106 53, 118 42, 138 42 Z" fill={fillMid} />
                </Svg>
            </Animated.View>

            <Animated.View style={[styles.haloLayer, { transform: [{ scale: innerScale }] }]}>
                <Svg width={296} height={296} viewBox="0 0 276 276">
                    <Path d="M138 68 C155 68, 169 79, 184 86 C200 93, 211 107, 210 126 C209 143, 201 157, 198 172 C195 188, 184 201, 168 206 C154 211, 148 215, 138 215 C125 215, 114 206, 101 200 C87 193, 77 180, 75 164 C73 148, 71 135, 75 120 C79 104, 91 93, 105 84 C118 76, 125 68, 138 68 Z" fill={fillInner} />
                </Svg>
            </Animated.View>

            <Animated.View style={[styles.rippleRing, ripple1Style]} />
            <Animated.View style={[styles.rippleRing, ripple2Style]} />
        </View>
    );
};

// Pantalla principal de inicio del usuario (voz, check-in emocional, puntos y avisos)
export const UserHomeScreen = () => {
    const router = useRouter();
    const activeUserId = useKayraStore((s) => s.activeUserId);
    const currentUser = useKayraStore((s) => s.currentUser || s.user || s.activeUser || null);
    const snapshot = useKayraStore((s) => s.snapshot);
    const submitEmotionCheckIn = useKayraStore((s) => s.submitEmotionCheckIn);

    const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

    const [escuchando, setEscuchando] = useState(false);
    const [faseVoz, setFaseVoz] = useState('idle'); // 'idle' | 'recording' | 'processing' | 'speaking'
    const [gestoVisual, setGestoVisual] = useState(null); // 'big_hug' | 'kiss_care' | 'calm_wave' | null
    const [gestoKey, setGestoKey] = useState(0);
    const [errorMic, setErrorMic] = useState('');

    const puntosReales = snapshot?.gamification?.calm_points ?? 0;
    const [puntosMostrados, setPuntosMostrados] = useState(puntosReales);
    const [monedasActivas, setMonedasActivas] = useState([]);
    const conteoTimerRef = useRef(null);
    const recorderRef = useRef(audioRecorder);
    recorderRef.current = audioRecorder;
    const bienestarRepoRef = useRef(new PerfilBienestarApiRepository());

    const [notificaciones, setNotificaciones] = useState([]);
    const [unreadCountApi, setUnreadCountApi] = useState(null);
    const [modalNotifVisible, setModalNotifVisible] = useState(false);

    useEffect(() => {
        setPuntosMostrados(puntosReales);
    }, [puntosReales]);

    const cargarNotificaciones = useCallback(async () => {
        const repo = bienestarRepoRef.current;
        if (typeof repo.obtenerNotificacionesActuales === 'function') {
            try {
                const data = await repo.obtenerNotificacionesActuales();
                const lista = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.items)
                        ? data.items
                        : Array.isArray(data?.notifications)
                            ? data.notifications
                            : [];

                setNotificaciones(lista);
                if (typeof data?.unread_count === 'number') {
                    setUnreadCountApi(data.unread_count);
                } else {
                    setUnreadCountApi(lista.filter((n) => !n.is_read).length);
                }
                return;
            } catch {
                // Respaldo al snapshot si el endpoint aún no está disponible
            }
        }

        const fallback = [];
        const alerts = Array.isArray(snapshot?.alerts) ? snapshot.alerts : [];
        const careReqs = Array.isArray(snapshot?.care_requests) ? snapshot.care_requests : [];

        alerts.forEach((a, idx) => {
            fallback.push({
                id: a.alert_id || `alert-${idx}`,
                title: a.title || 'Alerta de seguridad',
                body: a.description || 'Revisa el estado de tu cuenta.',
                is_read: Boolean(a.acknowledged),
            });
        });

        careReqs
            .filter((r) => r.status === 'pending')
            .forEach((r, idx) => {
                fallback.push({
                    id: r.request_id || `req-${idx}`,
                    title: r.title || 'Solicitud de cuidado',
                    body: r.message || 'Tienes una solicitud pendiente.',
                    is_read: false,
                });
            });

        setNotificaciones(fallback);
        setUnreadCountApi(fallback.filter((n) => !n.is_read).length);
    }, [snapshot]);

    useEffect(() => {
        let activo = true;
        (async () => {
            try {
                const vinculado = await bienestarRepoRef.current.vincularPuntosActual();
                if (!activo || !vinculado) return;
                if (typeof vinculado.calm_points === 'number') {
                    setPuntosMostrados(vinculado.calm_points);
                }
            } catch {
                // Mantiene el caché offline si no hay conexión
            }
            if (activo) {
                await cargarNotificaciones();
            }
        })();
        return () => {
            activo = false;
        };
    }, [cargarNotificaciones]);

    useEffect(() => {
        pausarWakeWordPorGrabacion(faseVoz !== 'idle');
        return () => {
            pausarWakeWordPorGrabacion(false);
        };
    }, [faseVoz]);

    useEffect(() => {
        return () => {
            if (conteoTimerRef.current) {
                clearInterval(conteoTimerRef.current);
            }
            Speech.stop?.();
            const rec = recorderRef.current;
            if (rec?.isRecording) {
                rec.stop().catch(() => {});
            }
        };
    }, []);

    const noLeidas = useMemo(() => {
        if (typeof unreadCountApi === 'number') return unreadCountApi;
        return notificaciones.filter((n) => !n.is_read).length;
    }, [unreadCountApi, notificaciones]);

    const abrirNotificaciones = async () => {
        setModalNotifVisible(true);
        if (noLeidas <= 0) return;

        setUnreadCountApi(0);
        setNotificaciones((prev) => prev.map((n) => ({ ...n, is_read: true })));

        const repo = bienestarRepoRef.current;
        if (typeof repo.marcarNotificacionesLeidas === 'function') {
            try {
                await repo.marcarNotificacionesLeidas();
            } catch {
                // Si falla, el siguiente fetch sincronizará con la BD
            }
        }
    };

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
    const colorEstadoVinculo = tieneVinculo ? COLOR_VINCULADO : COLOR_SIN_VINCULO;

    const fraseDelDia = useMemo(() => {
        const idx = new Date().getDate() % FRASES_DIARIAS.length;
        return FRASES_DIARIAS[idx];
    }, []);

    const irAMiId = () => {
        router.replace('/(carrier)/identity');
    };

    const lanzarRecompensaPuntos = (delta = 20) => {
        if (conteoTimerRef.current) {
            clearInterval(conteoTimerRef.current);
        }

        const cantidadFichas = 5;
        const inicio = puntosMostrados;
        const destino = inicio + delta;

        const nuevas = Array.from({ length: cantidadFichas }, (_, i) => ({
            id: `${Date.now()}-${i}`,
            anim: new Animated.Value(0),
            offsetX: (i - 2) * 14,
        }));
        setMonedasActivas(nuevas);

        nuevas.forEach((ficha, idx) => {
            Animated.sequence([
                Animated.delay(idx * 90),
                Animated.timing(ficha.anim, {
                    toValue: 1,
                    duration: 620,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: false,
                }),
            ]).start(({ finished }) => {
                if (finished && idx === nuevas.length - 1) {
                    setMonedasActivas([]);
                }
            });
        });

        const intervaloMs = Math.max(25, Math.min(60, Math.floor(750 / Math.max(delta, 1))));
        let actual = inicio;
        conteoTimerRef.current = setInterval(() => {
            actual += 1;
            setPuntosMostrados(actual);
            if (actual >= destino) {
                clearInterval(conteoTimerRef.current);
                conteoTimerRef.current = null;
            }
        }, intervaloMs);
    };

    const alternarMicrofono = async () => {
        setErrorMic('');

        if (faseVoz === 'speaking') {
            Speech.stop?.();
            setEscuchando(false);
            setFaseVoz('idle');
            return;
        }

        if (faseVoz === 'processing') return;

        // Inicia la grabación real de voz con expo-audio
        if (!escuchando) {
            try {
                const perm = await AudioModule.requestRecordingPermissionsAsync();
                if (!perm.granted) {
                    setErrorMic('Permite el acceso al micrófono para poder escucharte.');
                    return;
                }
                await setAudioModeAsync({
                    allowsRecording: true,
                    playsInSilentMode: true,
                });
                await audioRecorder.prepareToRecordAsync();
                audioRecorder.record();
                setEscuchando(true);
                setFaseVoz('recording');
            } catch {
                setErrorMic('No se pudo iniciar el micrófono.');
                setEscuchando(false);
                setFaseVoz('idle');
            }
            return;
        }

        // Detiene la grabación y envía el audio al backend
        setEscuchando(false);
        setFaseVoz('processing');

        try {
            await audioRecorder.stop();
            const uri = audioRecorder.uri;
            if (!uri) throw new Error('No se pudo obtener el audio');

            await setAudioModeAsync({
                allowsRecording: false,
                playsInSilentMode: true,
            });

            const baseUrl = (
                process.env.EXPO_PUBLIC_API_URL || API_BASE_DEFAULT
            ).replace(/\/$/, '');
            const userId = activeUserId || currentUser?.id || snapshot?.carrier?.id;
            if (!userId) throw new Error('No hay usuario autenticado');

            const formData = new FormData();
            formData.append('user_id', String(userId));
            if (snapshot?.carrier?.unique_id) {
                formData.append('carrier_id', String(snapshot.carrier.unique_id));
            }
            formData.append('occurred_at', new Date().toISOString());

            // En Web se convierte el blob/URI en archivo real; en nativo se pasa el objeto de archivo
            if (Platform.OS === 'web') {
                const audioResp = await fetch(uri);
                const blob = await audioResp.blob();
                const mimeType = (blob.type || 'audio/webm').split(';')[0];
                const ext = mimeType.includes('ogg') ? 'ogg' : mimeType.includes('mp4') ? 'm4a' : 'webm';
                formData.append('file', blob, `kayra-${Date.now()}.${ext}`);
            } else {
                formData.append('file', {
                    uri,
                    name: `kayra-${Date.now()}.m4a`,
                    type: 'audio/m4a',
                });
            }

            const res = await fetch(`${baseUrl}/communication/voice-companion/turn-audio`, {
                method: 'POST',
                body: formData,
            });
            if (!res.ok) {
                const errBody = await res.json().catch(() => ({}));
                throw new Error(errBody.detail || `HTTP ${res.status}`);
            }
            const data = await res.json();

            submitEmotionCheckIn?.(data.detected_mood || 'calm', {
                shareTranscriptWithCircle: false,
                silentToast: true,
            });
            lanzarRecompensaPuntos(20);

            setGestoVisual(data.ui_gesture || 'calm_wave');
            setGestoKey((k) => k + 1);
            setFaseVoz('speaking');

            if (data.reply_text && Speech?.speak) {
                Speech.stop();
                Speech.speak(data.reply_text, {
                    language: 'es-EC',
                    onDone: () => setFaseVoz('idle'),
                    onStopped: () => setFaseVoz('idle'),
                    onError: () => setFaseVoz('idle'),
                });
            } else {
                setFaseVoz('idle');
            }
        } catch (err) {
            setErrorMic(err?.message || 'No se pudo procesar tu audio.');
            setFaseVoz('idle');
        }
    };

    const headerDerecha = (
        <View style={styles.rightRow}>
            <Pressable
                onPress={abrirNotificaciones}
                accessibilityRole="button"
                accessibilityLabel="Notificaciones"
                hitSlop={6}
                style={({ pressed }) => [styles.bellButton, pressed && styles.pressed]}
            >
                <Bell size={18} color={VERDE_OSCURO} strokeWidth={2.2} />
                {noLeidas > 0 ? (
                    <View style={styles.bellCornerBadge}>
                        <Typography variant="caption" style={styles.bellCornerText}>
                            {noLeidas > 9 ? '9+' : noLeidas}
                        </Typography>
                    </View>
                ) : null}
            </Pressable>
            <BadgePill label={`✨ ${puntosMostrados} pts`} tone="amber" />
        </View>
    );

    return (
        <View style={styles.screen}>
            <FondoTopograficoKayra />

            <View style={styles.root}>
                <EmotionGestureOverlay
                    key={gestoKey}
                    gesture={gestoVisual}
                    visible={faseVoz === 'speaking'}
                />
                <Pressable
                    onPress={irAMiId}
                    style={({ pressed }) => [styles.headerCard, pressed && styles.pressed]}
                >
                    <HeaderGreeting
                        name={nombreUsuario}
                        subtitle={
                            <View style={styles.statusRow}>
                                <View style={[styles.statusDot, { backgroundColor: colorEstadoVinculo }]} />
                                <Typography
                                    variant="caption"
                                    style={[styles.statusText, { color: colorEstadoVinculo }]}
                                >
                                    {tieneVinculo ? 'En tu círculo' : 'Sin vínculo aún'}
                                </Typography>
                                <ChevronRight size={13} color={colorEstadoVinculo} strokeWidth={2.5} />
                            </View>
                        }
                        initials={inicial}
                        rightSlot={headerDerecha}
                    />
                </Pressable>

                <View style={styles.centerBlock}>
                    <Typography variant="display" color={colors.nightSlate} style={styles.question}>
                        ¿Cómo te sientes hoy?
                    </Typography>

                    <Pressable
                        onPress={alternarMicrofono}
                        accessibilityRole="button"
                        accessibilityLabel={escuchando ? 'Detener grabación' : 'Grabar audio'}
                        style={({ pressed }) => [styles.haloWrap, pressed && styles.pressed]}
                    >
                        <HaloOrganico escuchando={escuchando} />

                        {monedasActivas.map((ficha) => {
                            const translateX = ficha.anim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [ficha.offsetX, 118],
                            });
                            const translateY = ficha.anim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, -250],
                            });
                            const opacity = ficha.anim.interpolate({
                                inputRange: [0, 0.15, 0.85, 1],
                                outputRange: [0, 1, 1, 0],
                            });
                            const scale = ficha.anim.interpolate({
                                inputRange: [0, 0.5, 1],
                                outputRange: [0.7, 1.15, 0.65],
                            });

                            return (
                                <Animated.View
                                    key={ficha.id}
                                    pointerEvents="none"
                                    style={[
                                        styles.coinFly,
                                        { opacity, transform: [{ translateX }, { translateY }, { scale }] },
                                    ]}
                                >
                                    <Typography variant="caption" style={styles.coinText}>
                                        ●
                                    </Typography>
                                </Animated.View>
                            );
                        })}

                        <View
                            style={[
                                styles.micBtn,
                                (escuchando || faseVoz === 'recording') && styles.micBtnRecording,
                            ]}
                        >
                            {faseVoz === 'recording' || escuchando || faseVoz === 'speaking' ? (
                                <Square size={36} color={colors.white} fill={colors.white} />
                            ) : (
                                <Mic size={48} color={colors.white} strokeWidth={2.2} />
                            )}
                        </View>
                    </Pressable>

                    <Typography
                        variant="body"
                        style={[
                            styles.ctaHint,
                            { color: escuchando || faseVoz === 'recording' ? COLOR_SIN_VINCULO : VERDE_OSCURO },
                        ]}
                    >
                        {faseVoz === 'recording'
                            ? 'Te escucho con calma… toca para terminar'
                            : faseVoz === 'processing'
                                ? 'Analizando…'
                                : faseVoz === 'speaking'
                                    ? 'Escuchando respuesta… toca para detener'
                                    : 'Toca y desahógate, aquí estoy'}
                    </Typography>

                    {errorMic ? (
                        <Typography variant="caption" color={COLOR_SIN_VINCULO} style={styles.errorText}>
                            {errorMic}
                        </Typography>
                    ) : null}
                </View>

                <View style={styles.footer}>
                    <Typography variant="body" color={colors.nightSlate} style={styles.quote}>
                        {fraseDelDia}
                    </Typography>
                    <Typography variant="caption" color={colors.mutedText} style={styles.brand}>
                        KAYRA · Tu espacio seguro
                    </Typography>
                </View>
            </View>

            <Modal
                visible={modalNotifVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setModalNotifVisible(false)}
            >
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Typography variant="h2" color={colors.nightSlate}>
                                Notificaciones
                            </Typography>
                            <Pressable onPress={() => setModalNotifVisible(false)} hitSlop={8}>
                                <X size={20} color={colors.nightSlate} />
                            </Pressable>
                        </View>
                        <ScrollView style={styles.modalList}>
                            {notificaciones.length === 0 ? (
                                <Typography variant="body" color={colors.mutedText}>
                                    No tienes notificaciones por ahora.
                                </Typography>
                            ) : (
                                notificaciones.map((n, idx) => (
                                    <View key={n.id || `notif-${idx}`} style={styles.notifItem}>
                                        <Typography variant="body" style={styles.notifTitle}>
                                            {n.title || 'Aviso KAYRA'}
                                        </Typography>
                                        <Typography variant="caption" color={colors.mutedText}>
                                            {n.body || n.detail || ''}
                                        </Typography>
                                    </View>
                                ))
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

// Alias temporal para mantener compatibilidad con imports antiguos
export const CarrierTodayScreen = UserHomeScreen;

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        width: '100%',
        height: '100%',
        backgroundColor: colors.canvasBg,
        position: 'relative',
        overflow: 'hidden',
    },
    topoLayer: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        zIndex: 0,
    },
    topoSvg: {
        width: '100%',
        height: '100%',
    },
    root: {
        flex: 1,
        zIndex: 1,
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingTop: spacing.lg + 6,
        paddingBottom: spacing.md,
    },
    headerCard: {
        backgroundColor: colors.surface,
        borderRadius: radii.card,
        paddingHorizontal: spacing.md,
        paddingVertical: 11,
        borderWidth: 1,
        borderColor: 'rgba(15, 118, 110, 0.12)',
        shadowColor: '#0F766E',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 3,
    },
    rightRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    bellButton: {
        width: 36,
        height: 36,
        borderRadius: 999,
        backgroundColor: 'rgba(15, 118, 110, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(15, 118, 110, 0.16)',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    bellCornerBadge: {
        position: 'absolute',
        top: -3,
        right: -3,
        minWidth: 17,
        height: 17,
        borderRadius: 999,
        backgroundColor: COLOR_SIN_VINCULO,
        borderWidth: 1.5,
        borderColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 3,
    },
    bellCornerText: {
        color: colors.white,
        fontSize: 9.5,
        lineHeight: 11,
        fontWeight: '700',
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 999,
    },
    statusText: {
        fontSize: 12,
        lineHeight: 16,
        fontWeight: '700',
    },
    centerBlock: {
        flex: 1,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 2,
        paddingBottom: 6,
    },
    question: {
        fontSize: 28,
        lineHeight: 34,
        textAlign: 'center',
        fontWeight: '700',
        width: '100%',
        marginBottom: 8,
    },
    haloWrap: {
        width: 296,
        height: 296,
        alignItems: 'center',
        justifyContent: 'center',
    },
    haloSvgWrap: {
        position: 'absolute',
        width: 296,
        height: 296,
        alignItems: 'center',
        justifyContent: 'center',
    },
    haloLayer: {
        position: 'absolute',
        width: 296,
        height: 296,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rippleRing: {
        position: 'absolute',
        width: 122,
        height: 122,
        borderRadius: 999,
        borderWidth: 2,
    },
    coinFly: {
        position: 'absolute',
        width: 22,
        height: 22,
        borderRadius: 999,
        backgroundColor: '#F59E0B',
        borderWidth: 1.5,
        borderColor: '#FEF3C7',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
    },
    coinText: {
        color: '#FFFBEB',
        fontSize: 10,
        lineHeight: 12,
        fontWeight: '700',
    },
    micBtn: {
        width: 122,
        height: 122,
        borderRadius: radii.pill,
        backgroundColor: colors.primaryTeal,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.primaryTeal,
        shadowOpacity: 0.24,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 10 },
        elevation: 6,
    },
    micBtnRecording: { backgroundColor: colors.empathyCoral },
    ctaHint: {
        marginTop: -12,
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '600',
        textAlign: 'center',
    },
    errorText: {
        marginTop: 6,
        textAlign: 'center',
        paddingHorizontal: spacing.lg,
    },
    pressed: { transform: [{ scale: 0.97 }] },
    footer: {
        width: '100%',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingTop: 6,
        paddingBottom: 28,
        gap: 8,
    },
    quote: {
        textAlign: 'center',
        fontSize: 15,
        lineHeight: 22,
    },
    brand: {
        textAlign: 'center',
        fontSize: 12,
        opacity: 0.9,
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
        justifyContent: 'center',
        padding: spacing.md,
    },
    modalCard: {
        backgroundColor: colors.surface,
        borderRadius: radii.card,
        padding: spacing.md,
        maxHeight: '70%',
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    modalList: {
        maxHeight: 320,
    },
    notifItem: {
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(15, 118, 110, 0.12)',
        gap: 2,
    },
    notifTitle: {
        fontWeight: '700',
    },
});