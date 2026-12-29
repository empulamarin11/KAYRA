import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ArrowRight, ChevronLeft } from 'lucide-react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { InputField } from '../atoms/InputField.jsx';
import { KayraLogo } from '../atoms/KayraLogo.jsx';
import { Typography } from '../atoms/Typography.jsx';

/** Colores de los marcos Figma 02 · Iniciar sesión, 03 · Perfil, 04 · Vincular pulsera y 05 · Tu privacidad. */
export const FIGMA_ACCESO = Object.freeze({
    textoFuerte: '#163C36',
    textoSuave: '#405C53',
    acento: '#0F766E',
    acentoOscuro: '#115E59',
    tarjetaCrema: '#FFFCF5',
    tarjetaDurazno: '#FAF0DC',
    menta: '#E8F3EC',
    campo: '#F2F7F6',
    borde: '#D9E8E3',
});

const FUENTE = Object.freeze({ normal: 'Inter_400Regular', fuerte: 'Inter_600SemiBold' });

/** Texto con la medida exacta de Figma. alto: alto de línea; fuerte: seminegrita. */
export const TextoFigma = ({ talla = 16, alto = 20, fuerte = false, color = FIGMA_ACCESO.textoSuave, style, ...props }) => (
    <Typography color={color} style={[{ fontSize: talla, lineHeight: alto, fontFamily: fuerte ? FUENTE.fuerte : FUENTE.normal, fontWeight: 'normal', letterSpacing: fuerte ? -0.03 : -0.045 }, style]} {...props} />
);

export const BotonAtras = ({ etiqueta, onPress }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} style={({ pressed }) => [styles.atras, pressed && styles.presionado]}>
        <ChevronLeft size={18} color={FIGMA_ACCESO.acento} />
    </Pressable>
);

export const TituloAcceso = ({ titulo, descripcion }) => (
    <View style={styles.titulos}>
        <Typography variant="display" color={FIGMA_ACCESO.textoFuerte} accessibilityRole="header" style={styles.titulo}>{titulo}</Typography>
        <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={styles.texto}>{descripcion}</Typography>
    </View>
);

export const MarcaAcceso = () => (
    <View style={styles.marca}>
        <View style={styles.logo}><KayraLogo size={38} /></View>
        <Typography variant="micro" color={FIGMA_ACCESO.acento}>ACCESO A KAYRA</Typography>
    </View>
);

export const PasosRegistro = ({ paso, total, onAtras }) => (
    <View style={styles.pasos}>
        <View style={styles.marca}>
            <BotonAtras etiqueta={paso === 1 ? 'Volver al inicio' : 'Atrás'} onPress={onAtras} />
            <Typography variant="micro" color={FIGMA_ACCESO.acento}>{`Configuración  /  Paso ${paso}/${total}`}</Typography>
        </View>
        <View style={styles.barras}>
            {Array.from({ length: total }, (_, i) => <View key={i} style={[styles.barra, i < paso && styles.barraActiva]} />)}
        </View>
    </View>
);

export const TarjetaAcceso = ({ children, durazno = false, style }) => (
    <View style={[styles.tarjeta, durazno && styles.durazno, style]}>{children}</View>
);

export const CampoAcceso = ({ etiqueta, error, ayuda, ...campo }) => (
    <View style={styles.grupoCampo}>
        <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={styles.texto}>{etiqueta}</Typography>
        <InputField accessibilityLabel={etiqueta} placeholderTextColor={FIGMA_ACCESO.textoSuave} style={[styles.campo, error && styles.campoConError]} {...campo} />
        {error ? <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="polite">{error}</Typography> : null}
        {ayuda ? <Typography variant="micro" color={FIGMA_ACCESO.textoSuave}>{ayuda}</Typography> : null}
    </View>
);

export const BotonPrincipalAcceso = ({ etiqueta, onPress, cargando = false, deshabilitado = false, flecha = false }) => (
    <Pressable
        onPress={onPress}
        disabled={deshabilitado || cargando}
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityState={{ disabled: deshabilitado || cargando, busy: cargando }}
        style={({ pressed }) => [styles.principal, pressed && styles.presionado]}
    >
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
            <Defs>
                <LinearGradient id="degradadoAcceso" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor={FIGMA_ACCESO.acento} />
                    <Stop offset="1" stopColor={FIGMA_ACCESO.acentoOscuro} />
                </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" rx="0" fill="url(#degradadoAcceso)" />
        </Svg>
        {cargando ? <ActivityIndicator color={colors.white} /> : (
            <View style={styles.filaBoton}>
                <Typography variant="bodyBold" color={colors.white} style={styles.textoBoton}>{etiqueta}</Typography>
                {flecha ? <ArrowRight size={18} color={colors.white} /> : null}
            </View>
        )}
    </Pressable>
);

/** Botón claro: entrada rápida (con detalle) y selector de rol (con seleccionado). */
export const BotonSuave = ({ etiqueta, detalle, onPress, cargando = false, deshabilitado = false, seleccionado, color = FIGMA_ACCESO.acento, style }) => (
    <Pressable
        onPress={onPress}
        disabled={deshabilitado || cargando}
        accessibilityRole="button"
        accessibilityLabel={detalle ? `${etiqueta}, ${detalle}` : etiqueta}
        accessibilityState={{ disabled: deshabilitado || cargando, busy: cargando, selected: seleccionado }}
        style={({ pressed }) => [styles.suave, seleccionado === false && styles.suaveInactivo, seleccionado && styles.suaveElegido, pressed && styles.presionado, style]}
    >
        {cargando ? <ActivityIndicator color={FIGMA_ACCESO.acento} /> : (
            <>
                <Typography variant="bodyBold" color={color} align="center">{etiqueta}</Typography>
                {detalle ? <Typography variant="bodyBold" color={color} align="center">{detalle}</Typography> : null}
            </>
        )}
    </Pressable>
);

export const EnlaceAcceso = ({ etiqueta, onPress }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} style={styles.enlace}>
        <Typography variant="body" color={FIGMA_ACCESO.acento} align="center" style={styles.texto}>{etiqueta}</Typography>
    </Pressable>
);

/** Ilustración de la pulsera del marco 04. Es decorativa: no indica que haya una pulsera detectada. */
export const IlustracionPulsera = () => (
    <View style={styles.ilustracion} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height={120} viewBox="0 0 280 120">
            <Line x1="24" y1="60" x2="256" y2="60" stroke="#9CC9BE" strokeDasharray="3 5" />
            <Circle cx="140" cy="60" r="50" fill="#CDEBDF" />
            <Circle cx="140" cy="60" r="38" fill="#EAF6EF" stroke="#8CCDBB" />
            <G transform="rotate(-14 140 60)">
                <Rect x="74" y="44" width="132" height="32" rx="16" fill="#43A18C" />
                <Rect x="100" y="33" width="80" height="54" rx="20" fill="#115E59" />
                <Rect x="106" y="39" width="68" height="42" rx="15" fill="#0B3B37" />
                <Path d="M118 61h10l5-10 8 19 6-13 3 4h12" fill="none" stroke="#8FF0CF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </G>
        </Svg>
    </View>
);

const styles = StyleSheet.create({
    atras: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: FIGMA_ACCESO.borde, backgroundColor: FIGMA_ACCESO.menta, alignItems: 'center', justifyContent: 'center' },
    marca: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    logo: { width: 46, height: 46, borderRadius: 14, backgroundColor: FIGMA_ACCESO.menta, alignItems: 'center', justifyContent: 'center' },
    titulos: { gap: spacing.md },
    titulo: { fontSize: 32, lineHeight: 36, fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal' },
    texto: { fontSize: 16, lineHeight: 22 },
    pasos: { gap: spacing.md },
    barras: { flexDirection: 'row', gap: 6 },
    barra: { flex: 1, height: 5, borderRadius: 3, backgroundColor: FIGMA_ACCESO.borde },
    barraActiva: { backgroundColor: FIGMA_ACCESO.acento },
    tarjeta: {
        gap: spacing.md,
        padding: 18,
        borderRadius: 24,
        backgroundColor: FIGMA_ACCESO.tarjetaCrema,
        shadowColor: '#0F766E',
        shadowOpacity: 0.1,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 10 },
        elevation: 4,
    },
    durazno: { backgroundColor: FIGMA_ACCESO.tarjetaDurazno },
    grupoCampo: { gap: spacing.xs },
    campo: { minHeight: 50, borderRadius: 16, borderColor: FIGMA_ACCESO.borde, backgroundColor: FIGMA_ACCESO.campo, paddingHorizontal: 14, fontSize: 16, fontFamily: 'Inter_600SemiBold', color: FIGMA_ACCESO.textoFuerte },
    campoConError: { borderColor: colors.empathyCoral },
    principal: { minHeight: 59, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', shadowColor: FIGMA_ACCESO.acentoOscuro, shadowOpacity: 0.24, shadowRadius: 6, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
    filaBoton: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    textoBoton: { fontSize: 16, lineHeight: 22 },
    suave: { minHeight: 50, borderRadius: 16, borderWidth: 1, borderColor: FIGMA_ACCESO.borde, backgroundColor: FIGMA_ACCESO.menta, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm, paddingVertical: 5 },
    suaveInactivo: { backgroundColor: FIGMA_ACCESO.campo },
    suaveElegido: { borderColor: FIGMA_ACCESO.acento },
    presionado: { opacity: 0.85 },
    enlace: { minHeight: 44, justifyContent: 'center' },
    ilustracion: { borderRadius: 18, backgroundColor: '#E6F5ED', paddingVertical: spacing.md },
});
