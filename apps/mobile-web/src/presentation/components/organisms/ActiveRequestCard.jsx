import React from 'react';
import { StyleSheet, View } from 'react-native';
import { momentoCorto } from '../../../domain/communication/solicitudesCuidado.js';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../atoms/Typography.jsx';
import { BotonPrincipalAcceso, BotonSuave, EnlaceAcceso, FIGMA_ACCESO, TarjetaAcceso } from '../molecules/AccesoUI.jsx';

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
            <Typography variant="micro" color={esLlamada ? FIGMA_ACCESO.textoSuave : FIGMA_ACCESO.acento}>
                {esLlamada ? 'Solicitud de llamada' : 'Acompañamiento de ruta'}
            </Typography>
            <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={styles.frase}>{`«${actual?.note || frase}»`}</Typography>
            <Typography variant="body" color={esLlamada ? FIGMA_ACCESO.textoSuave : FIGMA_ACCESO.acento} style={styles.contexto} accessibilityLiveRegion="polite">
                {`${contexto} · ${describirEstado(solicitudes)}`}
            </Typography>
            {aviso ? <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="polite">{aviso}</Typography> : null}
            <View style={styles.acciones}>
                {esLlamada
                    ? <BotonPrincipalAcceso etiqueta={accion} onPress={onAccion} />
                    : <BotonSuave etiqueta={accion} onPress={onAccion} color={FIGMA_ACCESO.textoFuerte} style={styles.seguimiento} />}
                {atendiendo ? <EnlaceAcceso etiqueta="Marcar como atendida" onPress={() => onAtendida(actual)} /> : null}
            </View>
        </TarjetaAcceso>
    );
};

const styles = StyleSheet.create({
    tarjeta: { gap: spacing.sm },
    menta: { backgroundColor: FIGMA_ACCESO.menta },
    activa: { borderWidth: 1.5, borderColor: FIGMA_ACCESO.acento },
    frase: { fontSize: 18, lineHeight: 25 },
    contexto: { fontSize: 15, lineHeight: 21 },
    acciones: { marginTop: spacing.sm, gap: spacing.xs },
    seguimiento: { minHeight: 52, borderRadius: 26, backgroundColor: '#E5F2ED' },
});
