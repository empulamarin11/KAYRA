import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { spacing } from '../../../infrastructure/theme/tokens.js';
import { KayraLogo } from '../atoms/KayraLogo.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { BotonAtras, FIGMA_ACCESO } from '../molecules/AccesoUI.jsx';
import { FondoAtmosfera } from './AccesoTemplate.jsx';

const COLORES_FONDO = ['#ECFDF5', '#F5FCF8', '#D9F5E8'];

/**
 * Pantalla interior con el fondo y el encabezado de Figma. Va dentro de la plantilla de la Portadora o de la Cuidadora.
 * @param {{id: string, titulo: string, subtitulo: string, volverA: string, onVolver: () => void, children: React.ReactNode}} props
 *   id: identificador único del degradado. volverA: nombre de la pantalla anterior, para lectores de pantalla.
 *   conMarca (opcional): muestra el logo de KAYRA a la derecha del título. Por defecto no cambia nada.
 */
export const PantallaAtmosfera = ({ id, titulo, subtitulo, volverA, onVolver, conMarca = false, children }) => {
    const { height } = useWindowDimensions();
    return (
        <View style={[styles.raiz, { minHeight: height - 110 }]}>
            <View style={styles.fondo}><FondoAtmosfera id={id} colores={COLORES_FONDO} /></View>
            <View style={styles.cabecera}>
                <BotonAtras etiqueta={`Volver a ${volverA}`} onPress={onVolver} />
                <View style={styles.titulos}>
                    <Typography variant="h1" color={FIGMA_ACCESO.textoFuerte} accessibilityRole="header" style={styles.titulo}>{titulo}</Typography>
                    {subtitulo ? <Typography variant="micro" color={FIGMA_ACCESO.textoSuave}>{subtitulo}</Typography> : null}
                </View>
                {conMarca ? <View style={styles.marca} accessibilityLabel="KAYRA"><KayraLogo size={32} /></View> : null}
            </View>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    raiz: { gap: spacing.lg },
    // Las plantillas dejan un margen alrededor del contenido: el fondo lo cubre.
    fondo: { position: 'absolute', top: -spacing.lg, left: -spacing.lg, right: -spacing.lg, bottom: -spacing.xxl },
    cabecera: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    titulos: { flex: 1, gap: 2 },
    titulo: { fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal' },
    marca: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E7F7EF' },
});
