import React, { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors, getViewportFormat } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { useAvisoNuevo } from '../../hooks/useAvisoNuevo.js';
import { BotonClaro } from '../atoms/BotonClaro.jsx';
import { IconoCambio } from '../atoms/IconosFigma.jsx';
import { LogoAcceso } from '../atoms/LogoAcceso.jsx';
import { MarcoFigma, useBordesFigma } from '../atoms/MarcoFigma.jsx';
import { TituloFigma } from '../atoms/TituloFigma.jsx';
import { TextoFigma } from '../molecules/AccesoUI.jsx';
import { AlertBanner } from '../molecules/AlertBanner.jsx';
import { FondoKawsay } from '../organisms/FondoKawsay.jsx';

/** Colores de los marcos de Kawsay en Figma. */
export const KAWSAY = Object.freeze({
    fondo: '#F3FCFA',
    texto: '#163C36',
    textoSuave: '#405C53',
    acento: '#0F766E',
    acentoOscuro: '#115E59',
    pildora: '#E6F2EE',
    menta: '#E2F1E9',
    ambar: '#FFF1D7',
    ambarBorde: '#F0D49E',
    ambarTexto: '#663C0B',
});

/**
 * Marco de las pantallas de Kawsay. En el teléfono dibuja el fondo y el encabezado de Figma;
 * en tablet y escritorio usa la columna de la plantilla.
 * @param {{titulo: string, tallaTitulo?: number, onCambiarRol?: () => void, debajo?: React.ReactNode, sinMenu?: boolean, children: React.ReactNode}} props
 *   debajo: lo que no está en Figma; queda bajo la primera vista, al deslizar.
 *   sinMenu: la plantilla no muestra el menú ni pone desplazamiento (pantalla del cupón).
 */
export const PantallaKawsay = ({ titulo, tallaTitulo = 23, onCambiarRol, debajo, sinMenu = false, children }) => {
    const { width } = useWindowDimensions();
    const { top } = useBordesFigma();
    const [altoVisible, setAltoVisible] = useState(0);
    const aviso = useAvisoNuevo();
    // Kawsay muestra la desviación con su propia tarjeta: el aviso general la repetiría.
    const banner = aviso?.title.startsWith('Desviación KAWSAY') ? null : aviso;
    const setBanner = useKayraStore((s) => s.setBanner);
    const encabezado = (
        <>
            <View style={styles.titulo}>
                <LogoAcceso />
                <TituloFigma color={KAWSAY.texto} accessibilityRole="header" style={[styles.textoTitulo, { fontSize: tallaTitulo }]}>{titulo}</TituloFigma>
            </View>
            {onCambiarRol ? (
                <BotonClaro etiqueta="Cambiar vista de rol" onPress={onCambiarRol} estilo={styles.pildoraRol}>
                    <TextoFigma talla={11} alto={14} fuerte color={colors.primaryTeal}>Cambiar vista de rol</TextoFigma>
                    <IconoCambio color={colors.primaryTeal} />
                </BotonClaro>
            ) : null}
        </>
    );

    if (getViewportFormat(width) !== '9:16') {
        const columna = <View style={styles.columna}>{encabezado}{children}{debajo ? <View style={styles.debajoColumna}>{debajo}</View> : null}</View>;
        return sinMenu ? <ScrollView style={styles.pantalla} contentContainerStyle={styles.margenColumna}>{columna}</ScrollView> : columna;
    }
    return (
        <MarcoFigma>
            <ScrollView style={styles.pantalla} onLayout={({ nativeEvent }) => setAltoVisible(nativeEvent.layout.height)} showsVerticalScrollIndicator={false}>
                <View style={[styles.vista, { minHeight: altoVisible, paddingTop: top + 9 }]}>
                    <FondoKawsay />
                    {banner ? (
                        <View style={styles.banner}>
                            <AlertBanner tone={banner.tone} title={banner.title} message={banner.message} onDismiss={() => setBanner(null)} />
                        </View>
                    ) : null}
                    {encabezado}
                    {children}
                </View>
                {debajo ? <View style={styles.debajo}>{debajo}</View> : null}
            </ScrollView>
        </MarcoFigma>
    );
};

const styles = StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: KAWSAY.fondo },
    vista: { paddingHorizontal: 20, paddingBottom: 16 },
    columna: { width: '100%', maxWidth: 430, alignSelf: 'center' },
    margenColumna: { padding: 24 },
    banner: { marginBottom: 12 },
    titulo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    textoTitulo: { flex: 1, lineHeight: 30, marginTop: -22 },
    pildoraRol: { alignSelf: 'flex-start', minHeight: 28, height: 28, flexDirection: 'row', gap: 3, marginTop: 17, borderWidth: 0, borderRadius: 14, paddingHorizontal: 13, backgroundColor: KAWSAY.pildora },
    debajo: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 14 },
    debajoColumna: { marginTop: 20, gap: 14 },
});
