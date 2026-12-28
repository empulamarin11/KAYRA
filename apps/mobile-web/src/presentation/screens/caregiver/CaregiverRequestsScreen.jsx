import React, { useState } from 'react';
import { Linking, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { agruparSolicitudes, momentoCorto, tratoFamiliar } from '../../../domain/communication/solicitudesCuidado.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { spacing } from '../../../infrastructure/theme/tokens.js';
import { KayraLogo } from '../../components/atoms/KayraLogo.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { BotonSuave, FIGMA_ACCESO, TarjetaAcceso } from '../../components/molecules/AccesoUI.jsx';
import { ActiveRequestCard } from '../../components/organisms/ActiveRequestCard.jsx';
import { FondoAtmosfera } from '../../components/templates/AccesoTemplate.jsx';

const COLORES_FONDO = ['#ECFDF5', '#F5FCF8', '#F5F6DC'];
const EVENTOS_VISIBLES = 4;

/** Solicitudes y avisos de la persona cuidadora (Figma "Solicitudes y avisos"). */
export const CaregiverRequestsScreen = () => {
    const router = useRouter();
    const { height } = useWindowDimensions();
    const { carrier, caregiver, care_requests: solicitudes, timeline } = useKayraStore((s) => s.snapshot);
    const acceptCareRequest = useKayraStore((s) => s.acceptCareRequest);
    const [avisoLlamada, setAvisoLlamada] = useState(null);

    const { total, llamada, ruta } = agruparSolicitudes(solicitudes);
    const trato = tratoFamiliar(caregiver);
    const eventos = (timeline || []).slice(0, EVENTOS_VISIBLES);

    const llamar = async () => {
        const [actual] = llamada;
        const telefono = carrier.phone_number;
        const puedeMarcar = Boolean(telefono) && Platform.OS !== 'web';
        // "En llamada" solo si la app abre la llamada; si no, la solicitud queda en atención.
        const estado = puedeMarcar ? 'in_call' : 'accepted';
        if (actual && actual.status !== estado)
            void acceptCareRequest(actual, estado);
        if (!puedeMarcar) {
            setAvisoLlamada(telefono
                ? `Marca el ${telefono} desde tu teléfono.`
                : `KAYRA todavía no tiene el número de ${carrier.full_name}. Llama desde los contactos de tu teléfono.`);
            return;
        }
        try {
            await Linking.openURL(`tel:${telefono}`);
            setAvisoLlamada(null);
        }
        catch {
            setAvisoLlamada(`No se pudo abrir la llamada. Marca el ${telefono}.`);
        }
    };
    const verSeguimiento = () => {
        const [actual] = ruta;
        if (actual?.status === 'pending')
            void acceptCareRequest(actual, 'accepted');
        router.replace('/(caregiver)');
    };
    const atender = (solicitud) => {
        setAvisoLlamada(null);
        void acceptCareRequest(solicitud, 'completed');
    };

    return (
        <View style={[styles.raiz, { minHeight: height - 190 }]}>
            <View style={styles.fondo}>
                <FondoAtmosfera id="atmosferaSolicitudes" colores={COLORES_FONDO} />
            </View>

            <View style={styles.cabecera}>
                <View style={styles.logo}><KayraLogo size={38} /></View>
                <View style={styles.titulos}>
                    <Typography variant="h1" color={FIGMA_ACCESO.textoFuerte} accessibilityRole="header" style={styles.titulo}>Solicitudes y avisos</Typography>
                    <Typography variant="micro" color={FIGMA_ACCESO.textoSuave}>{`${carrier.full_name}  /  ID: ${carrier.unique_id}`}</Typography>
                </View>
            </View>
            <View style={styles.contador}>
                <Typography variant="body" color={FIGMA_ACCESO.textoSuave} style={styles.texto}>{total === 1 ? '1 activa' : `${total} activas`}</Typography>
            </View>

            <ActiveRequestCard
                tipo="llamada"
                solicitudes={llamada}
                frase={`${trato}, necesito hablar`}
                contexto={`${carrier.full_name} (${carrier.unique_id})`}
                accion={`Llamar a ${carrier.full_name} ahora`}
                onAccion={llamar}
                onAtendida={atender}
                aviso={avisoLlamada}
            />
            <ActiveRequestCard
                tipo="ruta"
                solicitudes={ruta}
                frase={`${trato}, voy por acá, acompáñeme`}
                contexto={ruta[0]?.location_label || `Ruta de ${carrier.full_name}`}
                accion="Ver seguimiento en vivo"
                onAccion={verSeguimiento}
                onAtendida={atender}
            />

            <TarjetaAcceso style={styles.actividad}>
                <Typography variant="micro" color={FIGMA_ACCESO.acento}>Actividad reciente</Typography>
                {eventos.length === 0 ? (
                    <Typography variant="body" color={FIGMA_ACCESO.textoSuave}>Todavía no hay actividad.</Typography>
                ) : eventos.map((evento) => (
                    <View key={evento.event_id} style={[styles.evento, evento.severity === 'positive' && styles.eventoPositivo]}>
                        <Typography variant="body" color={FIGMA_ACCESO.textoSuave}>
                            {[momentoCorto(evento.created_at), evento.title].filter(Boolean).join(' · ')}
                        </Typography>
                    </View>
                ))}
            </TarjetaAcceso>

            <BotonSuave etiqueta="Abrir Círculo de cuidado" color={FIGMA_ACCESO.textoFuerte} onPress={() => router.push('/(caregiver)/circle')} />
        </View>
    );
};

const styles = StyleSheet.create({
    raiz: { gap: spacing.lg },
    // La plantilla del cuidador deja un margen alrededor del contenido: el fondo lo cubre.
    fondo: { position: 'absolute', top: -spacing.lg, left: -spacing.lg, right: -spacing.lg, bottom: -spacing.xxl },
    cabecera: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    logo: { width: 46, height: 46, borderRadius: 14, backgroundColor: FIGMA_ACCESO.menta, alignItems: 'center', justifyContent: 'center' },
    titulos: { flex: 1, gap: 2 },
    titulo: { fontFamily: 'PlusJakartaSans_700Bold', fontWeight: 'normal' },
    contador: { alignSelf: 'flex-end', paddingHorizontal: 18, paddingVertical: 4, borderRadius: 16, backgroundColor: '#FFFBEB' },
    texto: { fontSize: 16, lineHeight: 22 },
    actividad: { gap: spacing.sm },
    evento: { minHeight: 34, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: FIGMA_ACCESO.campo },
    eventoPositivo: { backgroundColor: '#E7F7EF' },
});
