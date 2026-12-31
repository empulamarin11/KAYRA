import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { TituloFigma } from '../../components/atoms/TituloFigma.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { BotonKawsay } from '../../components/molecules/BotonKawsay.jsx';
import { StreakPointsCounter } from '../../components/molecules/StreakPointsCounter.jsx';
import { CheckInKawsay } from '../../components/organisms/CheckInKawsay.jsx';
import { WeeklyRewardChest } from '../../components/organisms/WeeklyRewardChest.jsx';
import { KAWSAY, PantallaKawsay } from '../../components/templates/PantallaKawsay.jsx';
import { useExperienciaKawsay } from '../../hooks/useExperienciaKawsay.js';

/** 10 · Retos · Juego y logros (Figma 1:1048). Lo pendiente se puede hacer desde aquí; nada resta puntos. */
export const RetosScreen = () => {
    const router = useRouter();
    const emocion = useKayraStore((s) => s.snapshot.latest_emotion);
    const submitEmotionCheckIn = useKayraStore((s) => s.submitEmotionCheckIn);
    const openWeeklyChest = useKayraStore((s) => s.openWeeklyChest);
    const setBanner = useKayraStore((s) => s.setBanner);
    const { progreso, retos, cofre } = useExperienciaKawsay();
    const hecho = (id) => retos.some((r) => r.id === id && r.completado);
    const completados = retos.filter((r) => r.completado).length;
    const sinAviso = (accion) => {
        const pendiente = accion();
        setBanner(null);
        return pendiente;
    };

    return (
        <PantallaKawsay titulo="Retos · Juego y logros" tallaTitulo={22}>
            <View style={styles.lista}>
                <TextoFigma talla={15} alto={20} fuerte>{`🔥 ${progreso.streak_days} días seguidos · ${completados} de ${retos.length} retos`}</TextoFigma>
                <StreakPointsCounter points={progreso.calm_points} goal={progreso.weekly_goal} streakDays={progreso.streak_days} />
                <CheckInKawsay completado={hecho('check-in')} emocion={emocion} onElegir={(valor) => sinAviso(() => submitEmotionCheckIn(valor))} />
                <View style={[styles.tarjeta, hecho('respiracion') && styles.hecho]}>
                    <View style={styles.fila}>
                        <TituloFigma color={KAWSAY.texto} style={styles.titulo}>{hecho('respiracion') ? 'Respiración completada ✓' : 'Respira a tu ritmo'}</TituloFigma>
                        {hecho('respiracion') ? null : <TextoFigma talla={12} alto={16} fuerte color={KAWSAY.acento}>+40 pts</TextoFigma>}
                    </View>
                    <TextoFigma talla={14} alto={20}>{hecho('respiracion') ? 'Hoy te diste un momento de calma.' : 'Inhala 4 s y exhala 6 s.'}</TextoFigma>
                    {hecho('respiracion') ? null : <BotonKawsay solido etiqueta="Empezar a respirar" talla={15} onPress={() => router.push('/(carrier)/kawsay?vista=respirar')} />}
                </View>
                <WeeklyRewardChest estado={cofre} goal={progreso.weekly_goal} onOpenChest={() => sinAviso(openWeeklyChest)} />
                <BotonKawsay etiqueta="Ver mis logros y premios" onPress={() => router.push('/(carrier)/kawsay?vista=logros')} />
                <BotonKawsay etiqueta="‹  Volver" onPress={() => router.replace('/(carrier)/kawsay')} />
            </View>
        </PantallaKawsay>
    );
};

const styles = StyleSheet.create({
    lista: { gap: 14, marginTop: 20 },
    tarjeta: { gap: 8, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: '#DCEBE5', backgroundColor: '#FFFFFF' },
    hecho: { backgroundColor: '#E5F3E9' },
    fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    titulo: { fontSize: 17, lineHeight: 22 },
});
