import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ESTADO_CUPON } from '../../../domain/wellness/experienciaKawsay.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { TituloFigma } from '../../components/atoms/TituloFigma.jsx';
import { TituloKawsay } from '../../components/atoms/TituloKawsay.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { AvisoRetornoAsistente } from '../../components/molecules/AvisoRetornoAsistente.jsx';
import { BadgeMedalItem } from '../../components/molecules/BadgeMedalItem.jsx';
import { BotonKawsay } from '../../components/molecules/BotonKawsay.jsx';
import { StreakPointsCounter } from '../../components/molecules/StreakPointsCounter.jsx';
import { WeeklyRewardChest } from '../../components/organisms/WeeklyRewardChest.jsx';
import { KAWSAY, PantallaKawsay } from '../../components/templates/PantallaKawsay.jsx';
import { useExperienciaKawsay } from '../../hooks/useExperienciaKawsay.js';
import { useRetornoAsistente } from '../../hooks/useRetornoAsistente.js';

const TEXTO_CUPON = {
    [ESTADO_CUPON.BLOQUEADO]: ['2×1 en helado / cine', 'Disponible al abrir el cofre'],
    [ESTADO_CUPON.DISPONIBLE]: ['Cupón desbloqueado', '2×1 en helado / cine por tu racha saludable'],
    [ESTADO_CUPON.USADO]: ['Cupón usado', '2×1 en helado / cine por tu racha saludable'],
};

/** Mis logros y recompensas (Figma 32:462) y su estado con el cofre abierto (32:629). */
export const LogrosKawsayScreen = () => {
    const router = useRouter();
    const openWeeklyChest = useKayraStore((s) => s.openWeeklyChest);
    const setBanner = useKayraStore((s) => s.setBanner);
    const { progreso, insignias, cofre, cupon } = useExperienciaKawsay();
    const retorno = useRetornoAsistente();
    const bloqueado = cupon.estado === ESTADO_CUPON.BLOQUEADO;
    const [titulo, detalle] = TEXTO_CUPON[cupon.estado];
    const abrirCofre = () => {
        const pendiente = openWeeklyChest();
        setBanner(null);
        void Promise.resolve(pendiente).finally(() => retorno.programar('chest'));
    };

    return (
        <PantallaKawsay titulo="Mis logros y recompensas" tallaTitulo={20} debajo={<BotonKawsay etiqueta="Ver los retos de hoy" onPress={() => router.push('/(carrier)/challenges')} />}>
            {retorno.activo ? <AvisoRetornoAsistente onVolver={retorno.volver} /> : null}
            <View style={styles.puntos}><StreakPointsCounter points={progreso.calm_points} goal={progreso.weekly_goal} streakDays={progreso.streak_days} /></View>
            <WeeklyRewardChest estado={cofre} goal={progreso.weekly_goal} onOpenChest={abrirCofre} />

            <View style={styles.insignias}>
                <TituloFigma color={KAWSAY.texto} style={styles.tituloInsignias}>Tus insignias de calma</TituloFigma>
                <View style={styles.filaInsignias}>{insignias.map((insignia) => <BadgeMedalItem key={insignia.id} badge={insignia} />)}</View>
            </View>

            <Pressable
                onPress={() => router.push('/(carrier)/coupon')}
                disabled={bloqueado}
                accessibilityRole={bloqueado ? undefined : 'button'}
                accessibilityLabel={`${titulo}. ${detalle}`}
                style={({ pressed }) => [styles.cupon, !bloqueado && styles.cuponActivo, pressed && styles.presionado]}
            >
                <View style={styles.flex}>
                    <View style={styles.tituloCupon}>
                        <Typography style={styles.boleto}>🎟️</Typography>
                        <TituloKawsay color={KAWSAY.ambarTexto} style={styles.textoCupon}>{titulo}</TituloKawsay>
                    </View>
                    <TextoFigma talla={13} alto={18} color={KAWSAY.ambarTexto} style={bloqueado && styles.detalleBloqueado}>{detalle}</TextoFigma>
                </View>
                {bloqueado ? null : <TextoFigma talla={22} alto={26} fuerte color={KAWSAY.ambarTexto}>›</TextoFigma>}
            </Pressable>

            <BotonKawsay etiqueta="‹  Volver" talla={18} onPress={() => router.replace({ pathname: '/(carrier)/kawsay', params: retorno.params })} estilo={styles.volver} />
        </PantallaKawsay>
    );
};

const styles = StyleSheet.create({
    flex: { flex: 1 },
    puntos: { marginTop: 35, marginBottom: 17 },
    insignias: { height: 150, marginTop: 17, marginBottom: 20, paddingTop: 20, paddingHorizontal: 15, borderRadius: 24, backgroundColor: '#FFFFFF' },
    tituloInsignias: { fontSize: 17, lineHeight: 22 },
    filaInsignias: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 7, paddingRight: 9, marginTop: 3 },
    cupon: { height: 79, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: 'transparent', backgroundColor: '#FFF5E5' },
    cuponActivo: { borderColor: KAWSAY.ambarBorde, backgroundColor: '#FFF2D7', paddingRight: 18, paddingBottom: 14 },
    tituloCupon: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    boleto: { fontSize: 15, lineHeight: 20 },
    textoCupon: { fontSize: 15.5, lineHeight: 22 },
    detalleBloqueado: { marginTop: 6 },
    volver: { height: 62, marginTop: 21, borderRadius: 28, backgroundColor: '#DFEFE9' },
    presionado: { opacity: 0.85 },
});
