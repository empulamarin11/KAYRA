import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../../../infrastructure/theme/tokens.js';
import { ESTADO_CUPON } from '../../../domain/wellness/experienciaKawsay.js';
import { BotonDegradado } from '../../components/atoms/BotonDegradado.jsx';
import { TituloKawsay } from '../../components/atoms/TituloKawsay.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { BotonKawsay } from '../../components/molecules/BotonKawsay.jsx';
import { KAWSAY, PantallaKawsay } from '../../components/templates/PantallaKawsay.jsx';
import { useExperienciaKawsay } from '../../hooks/useExperienciaKawsay.js';

/** Cupón de bienestar (Figma 29:541) y Cupón marcado como usado (29:619). Es una prueba: no hay descuento real. */
export const CuponBienestarScreen = () => {
    const router = useRouter();
    const { cupon, consultado, canjeando, error, probarCanje } = useExperienciaKawsay();
    const usado = cupon.estado === ESTADO_CUPON.USADO;
    const bloqueado = cupon.estado === ESTADO_CUPON.BLOQUEADO;
    const [rotulo, titulo, detalle] = usado
        ? ['PRUEBA DE CANJE', 'Cupón marcado como usado', 'Así se vería la confirmación de canje. No se ha aplicado un descuento real.']
        : ['RECOMPENSA KAWSAY', cupon.titulo, bloqueado ? 'Estará disponible cuando abras tu cofre semanal.' : cupon.descripcion];
    const volverAKawsay = () => router.replace('/(carrier)/kawsay');

    return (
        <PantallaKawsay titulo="Kawsay · Mi Calma" sinMenu>
            <View style={styles.tarjeta} accessibilityLiveRegion="polite">
                <Svg style={styles.brillo} width={180} height={180}>
                    <Defs>
                        <RadialGradient id="brilloCupon" cx="50%" cy="50%" r="50%">
                            <Stop offset="0" stopColor="#F59E0B" stopOpacity="0.38" />
                            <Stop offset="0.8" stopColor="#F59E0B" stopOpacity="0" />
                        </RadialGradient>
                    </Defs>
                    <Rect width="180" height="180" fill="url(#brilloCupon)" />
                </Svg>
                <Typography style={styles.boleto}>🎟️</Typography>
                <TextoFigma talla={12} alto={16} fuerte color={KAWSAY.ambarTexto} align="center" style={styles.rotulo}>{rotulo}</TextoFigma>
                <View style={styles.zonaTitulo}>
                    <TituloKawsay color={KAWSAY.ambarTexto} align="center" accessibilityRole="header" style={styles.titulo}>{titulo}</TituloKawsay>
                </View>
                <TextoFigma talla={15} alto={19} color={KAWSAY.ambarTexto} align="center">{detalle}</TextoFigma>
            </View>
            {error ? <TextoFigma talla={13} alto={18} color={colors.empathyCoral} align="center" accessibilityRole="alert" style={styles.error}>{error}</TextoFigma> : null}
            {usado || bloqueado
                ? <BotonDegradado etiqueta="Volver a Kawsay" onPress={volverAKawsay} idDegradado="degradadoCupon" />
                : <BotonDegradado etiqueta="Probar canje" onPress={probarCanje} cargando={canjeando || !consultado} idDegradado="degradadoCupon" />}
            <BotonKawsay etiqueta="Volver al cofre" talla={15} onPress={() => router.replace('/(carrier)/kawsay?vista=logros')} estilo={styles.volver} />
        </PantallaKawsay>
    );
};

const styles = StyleSheet.create({
    tarjeta: { height: 326, marginTop: 107, marginBottom: 29, paddingHorizontal: 28, paddingTop: 30, alignItems: 'center', borderRadius: 24, borderWidth: 1, borderColor: KAWSAY.ambarBorde, backgroundColor: '#FFF2D7', overflow: 'hidden' },
    brillo: { position: 'absolute', top: -9, alignSelf: 'center' },
    boleto: { fontSize: 40, lineHeight: 46 },
    rotulo: { marginTop: 39, letterSpacing: 0 },
    zonaTitulo: { minHeight: 76, marginTop: 19, marginBottom: 4 },
    titulo: { fontSize: 24.5, lineHeight: 30 },
    volver: { height: 49, marginTop: 6 },
    error: { marginTop: -16, marginBottom: 12 },
});
