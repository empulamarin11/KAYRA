import React from 'react';
import { StyleSheet, View } from 'react-native';
import { momentoCorto } from '../../../domain/communication/solicitudesCuidado.js';
import { colors } from '../../../infrastructure/theme/tokens.js';
import { BotonClaro } from '../atoms/BotonClaro.jsx';
import { BotonDegradado } from '../atoms/BotonDegradado.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { EnlaceAcceso, FIGMA_ACCESO, TarjetaAcceso, TextoFigma } from '../molecules/AccesoUI.jsx';

const describirEstado = (solicitudes) => {
    const [actual, ...otras] = solicitudes;
    if (!actual) return 'Sin solicitud activa';
    const hora = momentoCorto(actual.created_at);
    const estado = {
        accepted: 'La estás atendiendo',
        in_call: 'En llamada',
    }[actual.status] || `Te espera${hora ? ` (${hora})` : ''}`;
    return otras.length ? `${estado} · ${otras.length} más` : estado;
};

/**
 * Tarjeta de "Solicitudes y avisos" (Figma). Siempre es visible, haya o no una solicitud abierta.
 * @param {{tipo: 'llamada' | 'ruta', solicitudes: object[], frase: string, contexto: string, accion: string,
 *   onAccion: () => void, onAtendida: (solicitud: object) => void, aviso?: string | null}} props
 */
export const ActiveRequestCard = ({ tipo, solicitudes, frase, contexto, accion, onAccion, onAtendida, aviso }) => {
    const [actual] = solicitudes;
    const esLlamada = tipo === 'llamada';
    const atendiendo = actual?.status === 'accepted' || actual?.status === 'in_call';

    return (
        <TarjetaAcceso durazno={esLlamada} style={[styles.tarjeta, !esLlamada && styles.menta, actual && styles.activa]}>
            <TextoFigma talla={11} alto={14} fuerte color={esLlamada ? FIGMA_ACCESO.textoSuave : FIGMA_ACCESO.acento}>
                {esLlamada ? 'Solicitud de llamada' : 'Acompañamiento de ruta'}
            </TextoFigma>
            <TextoFigma talla={esLlamada ? 19 : 16} alto={24} style={[styles.frase, !esLlamada && styles.fraseRuta]}>{`«${actual?.note || frase}»`}</TextoFigma>
            <TextoFigma color={esLlamada ? FIGMA_ACCESO.textoSuave : FIGMA_ACCESO.acento} style={styles.contexto} accessibilityLiveRegion="polite">
                {`${contexto} · ${describirEstado(solicitudes)}`}
            </TextoFigma>
            {aviso ? <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="polite">{aviso}</Typography> : null}
            <View style={styles.acciones}>
                {esLlamada
                    ? <BotonDegradado etiqueta={accion} idDegradado="degradadoLlamar" onPress={onAccion} estilo={styles.llamar} />
                    : (
                        <BotonClaro etiqueta={accion} onPress={onAccion} estilo={styles.seguimiento}>
                            <TextoFigma fuerte color={FIGMA_ACCESO.textoFuerte}>{accion}</TextoFigma>
                        </BotonClaro>
                    )}
                {atendiendo ? <EnlaceAcceso etiqueta="Marcar como atendida" onPress={() => onAtendida(actual)} /> : null}
            </View>
        </TarjetaAcceso>
    );
};

// Medidas tomadas del marco de Figma de 390 × 844.
const styles = StyleSheet.create({
    tarjeta: { gap: 0, marginTop: 16, paddingTop: 14, paddingLeft: 15, paddingRight: 20, paddingBottom: 1 },
    menta: { backgroundColor: FIGMA_ACCESO.menta, paddingBottom: 6 },
    activa: { borderWidth: 1.5, borderColor: FIGMA_ACCESO.acento },
    frase: { marginTop: 10 },
    fraseRuta: { marginTop: 9, marginBottom: 1 },
    contexto: { marginTop: 12 },
    acciones: { marginTop: 19, marginLeft: -3 },
    llamar: { height: 56 },
    seguimiento: { borderRadius: 26, backgroundColor: '#E5F2ED' },
});
