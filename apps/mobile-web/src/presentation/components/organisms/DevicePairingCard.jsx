import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { colors } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../atoms/Typography.jsx';
import { BotonSuave, EnlaceAcceso, FIGMA_ACCESO, TarjetaAcceso } from '../molecules/AccesoUI.jsx';

/**
 * Tarjeta "ID de pulsera" de Figma (Mi ID y privacidad).
 * @param {{uniqueId: string, ownerName: string, deviceMac?: string, pairedName: string, onCopied?: () => void,
 *   consentActive?: boolean, showHardwareLink?: boolean}} props showHardwareLink: enlace a la pantalla de la pulsera.
 */
export const DevicePairingCard = ({ uniqueId, ownerName, deviceMac, pairedName, onCopied, consentActive = true, showHardwareLink = true }) => {
    const router = useRouter();
    const [aviso, setAviso] = useState(null);
    const temporizador = useRef(null);
    useEffect(() => () => clearTimeout(temporizador.current), []);

    const copiar = async () => {
        try {
            await Clipboard.setStringAsync(uniqueId);
            setAviso('copiado');
            onCopied?.();
        }
        catch {
            setAviso('error');
        }
        clearTimeout(temporizador.current);
        temporizador.current = setTimeout(() => setAviso(null), 2500);
    };

    return (
        <TarjetaAcceso style={styles.tarjeta}>
            <Typography variant="micro" color={FIGMA_ACCESO.acento}>{`ID de pulsera · ${ownerName}`}</Typography>
            <Typography variant="display" color={FIGMA_ACCESO.textoFuerte} style={styles.id}>{uniqueId}</Typography>
            <Typography variant="body" color={FIGMA_ACCESO.acento} style={styles.texto}>{`Vinculado con ${pairedName}`}</Typography>
            <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>
                {`MAC ${deviceMac || 'sin registrar'} · ${consentActive ? 'Consentimiento activo' : 'Consentimiento pausado'}`}
            </Typography>
            <BotonSuave etiqueta={aviso === 'copiado' ? '¡ID copiado!' : 'Copiar ID para familiar'} onPress={copiar} style={styles.boton} />
            {aviso === 'error' ? (
                <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="polite">{`No se pudo copiar. Escribe este ID: ${uniqueId}`}</Typography>
            ) : null}
            {showHardwareLink ? <EnlaceAcceso etiqueta="Ver estado de mi pulsera" onPress={() => router.push('/(carrier)/hardware')} /> : null}
        </TarjetaAcceso>
    );
};

const styles = StyleSheet.create({
    tarjeta: { gap: 6, backgroundColor: FIGMA_ACCESO.menta },
    id: { fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal' },
    texto: { fontSize: 16, lineHeight: 22 },
    boton: { marginTop: 6 },
});
