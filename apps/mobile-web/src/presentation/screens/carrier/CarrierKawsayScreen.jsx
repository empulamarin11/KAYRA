import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { avisoPreventivo, nivelDeCalma } from '../../../domain/wellness/experienciaKawsay.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { IconoTrofeo } from '../../components/atoms/IconosKawsay.jsx';
import { TituloFigma } from '../../components/atoms/TituloFigma.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { AvisoRetornoAsistente } from '../../components/molecules/AvisoRetornoAsistente.jsx';
import { BotonKawsay } from '../../components/molecules/BotonKawsay.jsx';
import { BehavioralBaselineCard } from '../../components/organisms/BehavioralBaselineCard.jsx';
import { BreathingGameCircle } from '../../components/organisms/BreathingGameCircle.jsx';
import { CheckInKawsay } from '../../components/organisms/CheckInKawsay.jsx';
import { KAWSAY, PantallaKawsay } from '../../components/templates/PantallaKawsay.jsx';
import { useExperienciaKawsay } from '../../hooks/useExperienciaKawsay.js';
import { FASE, useRespiracionGuiada } from '../../hooks/useRespiracionGuiada.js';
import { useRetornoAsistente } from '../../hooks/useRetornoAsistente.js';

/**
 * A3 · Mi Calma (Figma 1:1906) y su rutina: Inhalar (1:2009), Exhalar (16:884) y Rutina completada (16:970).
 * @param {{empezarRespirando?: boolean}} props
 */
export const CarrierKawsayScreen = ({ empezarRespirando = false }) => {
    const router = useRouter();
    const kawsay = useKayraStore((s) => s.snapshot.kawsay);
    const hayAviso = useKayraStore((s) => Boolean(avisoPreventivo(s.snapshot)));
    const calma = useKayraStore((s) => nivelDeCalma(s.snapshot));
    const latidos = useKayraStore((s) => s.snapshot.telemetry.heart_rate_bpm);
    const emocion = useKayraStore((s) => s.snapshot.latest_emotion);
    const completeBreathing = useKayraStore((s) => s.completeBreathingSession);
    const submitEmotionCheckIn = useKayraStore((s) => s.submitEmotionCheckIn);
    const switchRoleView = useKayraStore((s) => s.switchRoleView);
    const setBanner = useKayraStore((s) => s.setBanner);
    const { retos } = useExperienciaKawsay();
    const retorno = useRetornoAsistente();
    // La pantalla ya muestra el resultado: sin esto, el aviso del store aparecería repetido en la siguiente.
    const sinAviso = (accion) => {
        const pendiente = accion();
        setBanner(null);
        return pendiente;
    };
    const terminarRutina = () => {
        void Promise.resolve(sinAviso(completeBreathing)).finally(() => retorno.programar('breathing'));
    };
    const { fase, iniciar, salir } = useRespiracionGuiada(terminarRutina, { empezar: empezarRespirando });

    const cambiarRol = async () => {
        await switchRoleView('caregiver');
        router.replace('/(caregiver)');
    };
    const verLogros = () => router.push({ pathname: '/(carrier)/kawsay', params: { ...retorno.params, vista: 'logros' } });
    const enInicio = fase === FASE.INICIO;
    const completada = fase === FASE.COMPLETADA;
    const checkInHecho = retos.some((r) => r.id === 'check-in' && r.completado);

    // Figma no los muestra en este marco: en el teléfono quedan al deslizar.
    const debajo = enInicio ? (
        <>
            <CheckInKawsay completado={checkInHecho} emocion={emocion} onElegir={(valor) => sinAviso(() => submitEmotionCheckIn(valor))} />
            <BotonKawsay etiqueta={`Retos de hoy · ${retos.filter((r) => r.completado).length} de ${retos.length}`} onPress={() => router.push('/(carrier)/challenges')} />
        </>
    ) : null;

    return (
        <PantallaKawsay titulo="Kawsay · Mi Calma" onCambiarRol={cambiarRol} debajo={debajo}>
            {enInicio && retorno.activo ? <AvisoRetornoAsistente onVolver={retorno.volver} /> : null}
            {enInicio && hayAviso ? (
                <Pressable onPress={() => router.push('/(carrier)/wellness-alert')} accessibilityRole="button" style={({ pressed }) => [styles.aviso, pressed && styles.presionado]}>
                    <View style={styles.flex}>
                        <TituloFigma color={KAWSAY.ambarTexto} style={styles.tituloAviso}>Notamos un cambio en tu ritmo</TituloFigma>
                        <TextoFigma talla={13} alto={18} color={KAWSAY.ambarTexto}>Mira qué puede ayudarte hoy.</TextoFigma>
                    </View>
                    <TextoFigma talla={20} fuerte color={KAWSAY.ambarTexto}>›</TextoFigma>
                </Pressable>
            ) : null}

            <View style={completada ? styles.circuloFinal : styles.circulo}><BreathingGameCircle fase={fase} /></View>

            {completada ? (
                <>
                    <TextoFigma talla={15} alto={20} fuerte align="center" style={styles.fraseFinal}>Hoy te diste un momento de calma.</TextoFigma>
                    <BotonKawsay solido etiqueta="Ver mis logros y premios" onPress={verLogros} icono={<Typography style={styles.trofeo}>🏆</Typography>} estilo={styles.botonLogrosFinal} />
                    <BotonKawsay etiqueta="Volver a Kawsay" onPress={salir} estilo={styles.botonVolver} />
                </>
            ) : (
                <>
                    <TextoFigma talla={17} alto={22} fuerte color={KAWSAY.texto} align="center" style={styles.ritmo}>{enInicio ? 'Inhala 4s · Exhala 6s' : 'Inhala 4 s · Exhala 6 s'}</TextoFigma>
                    {enInicio ? (
                        <>
                            <BotonDegradado etiqueta="Respirar (+40 pts)" onPress={iniciar} idDegradado="degradadoRespirar" estilo={styles.botonRespirar} />
                            <BehavioralBaselineCard kawsay={kawsay} heartRateBpm={latidos} calma={calma} />
                            <BotonKawsay etiqueta="Ver mis logros y premios" talla={17} onPress={verLogros} icono={<IconoTrofeo color={KAWSAY.acentoOscuro} />} estilo={styles.botonLogros} />
                        </>
                    ) : (
                        <>
                            <BotonDegradado etiqueta="Volver a Kawsay" onPress={salir} idDegradado="degradadoVolverKawsay" />
                            <View style={styles.flex} />
                            <Pressable onPress={kayraUseCases.callLinea171Op6} accessibilityRole="link" accessibilityLabel="Llamar a la Línea 171, opción 6. Orientación gratuita" style={styles.linea171}>
                                <TextoFigma talla={16} alto={22} fuerte color={KAWSAY.acento} align="center">Orientación gratuita · Línea 171 (Op. 6)</TextoFigma>
                            </Pressable>
                        </>
                    )}
                </>
            )}
        </PantallaKawsay>
    );
};

// Medidas del marco de Figma de 390 × 844.
const styles = StyleSheet.create({
    flex: { flex: 1 },
    circulo: { marginTop: 6 },
    circuloFinal: { marginTop: -28 },
    ritmo: { marginTop: -2, marginBottom: 14 },
    botonRespirar: { height: 64, marginBottom: 12 },
    botonLogros: { height: 61, justifyContent: 'flex-start', gap: 13, paddingLeft: 26, borderRadius: 28, marginTop: 20 },
    linea171: { minHeight: 44, justifyContent: 'center', marginBottom: -13 },
    fraseFinal: { marginTop: -25, marginBottom: 83 },
    botonLogrosFinal: { height: 63, borderRadius: 20, marginBottom: 12 },
    botonVolver: { height: 57, borderRadius: 20, backgroundColor: '#DFF1E9', boxShadow: '0px 5px 10px rgba(17, 94, 89, 0.18)' },
    trofeo: { fontSize: 16, lineHeight: 22 },
    aviso: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: KAWSAY.ambarBorde, backgroundColor: KAWSAY.ambar },
    tituloAviso: { fontSize: 15, lineHeight: 20 },
    presionado: { opacity: 0.85 },
});
