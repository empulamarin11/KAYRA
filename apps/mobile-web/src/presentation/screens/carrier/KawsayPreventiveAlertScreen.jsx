import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { avisoPreventivo } from '../../../domain/wellness/experienciaKawsay.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { TituloFigma } from '../../components/atoms/TituloFigma.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { BotonKawsay } from '../../components/molecules/BotonKawsay.jsx';
import { KAWSAY, PantallaKawsay } from '../../components/templates/PantallaKawsay.jsx';

/** 14 · Aviso preventivo Kawsay (Figma 1:1436). Sugiere apoyo; no es un diagnóstico. */
export const KawsayPreventiveAlertScreen = () => {
    const router = useRouter();
    const kawsay = useKayraStore((s) => s.snapshot.kawsay);
    const nombreCuidadora = useKayraStore((s) => s.snapshot.caregiver?.full_name || 'tu familiar');
    const sendCareRequest = useKayraStore((s) => s.sendCareRequest);
    const [aviso, setAviso] = useState('');
    const sugerencia = useKayraStore((s) => avisoPreventivo(s.snapshot));
    const hayAviso = Boolean(sugerencia);

    const pedirCompania = async () => {
        setAviso('Enviando aviso…');
        await sendCareRequest('need_to_talk');
        // Sin conexión, el store guarda la solicitud y la envía después.
        const enviado = useKayraStore.getState().backendOnline;
        setAviso(enviado ? `Avisamos a ${nombreCuidadora} ✓` : 'Se enviará al recuperar la conexión');
    };

    return (
        <PantallaKawsay titulo="Aviso preventivo">
            <View style={[styles.tarjeta, !hayAviso && styles.enCalma]}>
                <TituloFigma color={hayAviso ? KAWSAY.ambarTexto : KAWSAY.texto} style={styles.titulo}>
                    {hayAviso ? 'Tu ritmo cambió estos días' : 'Tu ritmo está en equilibrio'}
                </TituloFigma>
                <TextoFigma talla={15} alto={22} color={hayAviso ? KAWSAY.ambarTexto : KAWSAY.textoSuave}>{sugerencia ?? kawsay.recommendation}</TextoFigma>
                {hayAviso ? <TextoFigma talla={12} alto={17} color={KAWSAY.ambarTexto}>Es una sugerencia según tus últimos 7 días, no un diagnóstico.</TextoFigma> : null}
            </View>
            <View style={styles.acciones}>
                {hayAviso ? (
                    <>
                        <BotonDegradado etiqueta={aviso || `Hablar con ${nombreCuidadora}`} onPress={pedirCompania} deshabilitado={Boolean(aviso)} idDegradado="degradadoAviso" />
                        <BotonKawsay etiqueta="Llamar a la Línea 171 (Op. 6)" onPress={kayraUseCases.callLinea171Op6} />
                    </>
                ) : null}
                <BotonKawsay etiqueta="Respirar un momento" onPress={() => router.push('/(carrier)/kawsay?vista=respirar')} />
                <BotonKawsay etiqueta="‹  Volver" onPress={() => router.replace('/(carrier)/kawsay')} />
            </View>
        </PantallaKawsay>
    );
};

const styles = StyleSheet.create({
    tarjeta: { gap: 12, marginTop: 35, padding: 22, borderRadius: 24, borderWidth: 1, borderColor: KAWSAY.ambarBorde, backgroundColor: KAWSAY.ambar },
    enCalma: { borderColor: '#DCEBE5', backgroundColor: '#FFFFFF' },
    titulo: { fontSize: 21, lineHeight: 27 },
    acciones: { gap: 12, marginTop: 24 },
});
