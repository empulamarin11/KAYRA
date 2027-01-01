import React, { useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { agruparSolicitudes, momentoCorto, tratoFamiliar } from '../../../domain/communication/solicitudesCuidado.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
import { BotonClaro } from '../../components/atoms/BotonClaro.jsx';
import { IconoCambio } from '../../components/atoms/IconosFigma.jsx';
import { LogoAcceso } from '../../components/atoms/LogoAcceso.jsx';
import { TituloFigma } from '../../components/atoms/TituloFigma.jsx';
import { AlertBanner } from '../../components/molecules/AlertBanner.jsx';
import { AvisoRetornoAsistente } from '../../components/molecules/AvisoRetornoAsistente.jsx';
import { BotonSuave, FIGMA_ACCESO, TarjetaAcceso, TextoFigma } from '../../components/molecules/AccesoUI.jsx';
import { ActiveRequestCard } from '../../components/organisms/ActiveRequestCard.jsx';
import { FondoAcceso } from '../../components/organisms/FondoAcceso.jsx';
import { MarcoFigma, useBordesFigma } from '../../components/atoms/MarcoFigma.jsx';
import { useAvisoNuevo } from '../../hooks/useAvisoNuevo.js';
import { useRetornoAsistente } from '../../hooks/useRetornoAsistente.js';

const COLORES_FONDO = ['#EEFDF7', '#F2FBF9', '#F6F9E3'];
const EVENTOS_VISIBLES = 3;

/** Solicitudes y avisos de la persona cuidadora (Figma "Solicitudes y avisos"). */
export const CaregiverRequestsScreen = () => {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const { top } = useBordesFigma();
    // En el teléfono esta pantalla dibuja su propio encabezado; en tablet y escritorio lo pone la plantilla.
    const esTelefono = getViewportFormat(width) === '9:16';
    const banner = useAvisoNuevo();
    const setBanner = useKayraStore((s) => s.setBanner);
    const switchRoleView = useKayraStore((s) => s.switchRoleView);
    const { carrier, caregiver, care_requests: solicitudes, timeline } = useKayraStore((s) => s.snapshot);
    const acceptCareRequest = useKayraStore((s) => s.acceptCareRequest);
    const retorno = useRetornoAsistente();
    const [altoVisible, setAltoVisible] = useState(0);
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
        if (actual && actual.status !== estado) {
            void Promise.resolve(acceptCareRequest(actual, estado)).finally(() => {
                if (puedeMarcar) retorno.programar('requests');
            });
        } else if (puedeMarcar) {
            retorno.programar('requests');
        }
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
    const cambiarRol = async () => {
        await switchRoleView('carrier');
        router.replace('/(carrier)');
    };
    const atender = (solicitud) => {
        setAvisoLlamada(null);
        void Promise.resolve(acceptCareRequest(solicitud, 'completed')).finally(() => retorno.programar('requests'));
    };

    const contenido = (
        <>
            <View style={styles.cabecera}>
                <LogoAcceso />
                <View style={styles.titulos}>
                    <TituloFigma color={FIGMA_ACCESO.textoFuerte} accessibilityRole="header" style={styles.titulo}>Solicitudes y avisos</TituloFigma>
                    <TextoFigma talla={11} alto={14} fuerte style={styles.persona}>{`${carrier.full_name}  /  ID: ${carrier.unique_id}`}</TextoFigma>
                </View>
            </View>
            <View style={styles.fila}>
                {esTelefono ? (
                    <BotonClaro etiqueta="Cambiar vista de rol" onPress={cambiarRol} estilo={styles.cambiarRol}>
                        <TextoFigma talla={11} alto={14} fuerte color={FIGMA_ACCESO.acento}>Cambiar vista de rol</TextoFigma>
                        <IconoCambio color={FIGMA_ACCESO.acento} />
                    </BotonClaro>
                ) : <View />}
                <View style={styles.contador}>
                    <TextoFigma>{total === 1 ? '1 activa' : `${total} activas`}</TextoFigma>
                </View>
            </View>

            {retorno.activo ? <AvisoRetornoAsistente onVolver={retorno.volver} /> : null}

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
                <TextoFigma talla={11} alto={14} fuerte color={FIGMA_ACCESO.acento} style={styles.actividadTitulo}>Actividad reciente</TextoFigma>
                {eventos.length === 0 ? (
                    <TextoFigma>Todavía no hay actividad.</TextoFigma>
                ) : eventos.map((evento) => {
                    const momento = momentoCorto(evento.created_at);
                    // Figma escribe más pequeño lo que no es de hoy ("Ayer · …").
                    const esDeHoy = momento.includes(':');
                    return (
                        <View key={evento.event_id} style={[styles.evento, evento.severity === 'positive' && styles.eventoPositivo]}>
                            <TextoFigma talla={esDeHoy ? 16 : 11} alto={esDeHoy ? 20 : 14} fuerte={!esDeHoy}>
                                {[momento, evento.title].filter(Boolean).join(' · ')}
                            </TextoFigma>
                        </View>
                    );
                })}
            </TarjetaAcceso>
        </>
    );
    // No está en Figma: en el teléfono queda debajo de la primera vista, al deslizar.
    const accesoCirculo = (
        <BotonSuave etiqueta="Abrir Círculo de cuidado" color={FIGMA_ACCESO.textoFuerte} onPress={() => router.push('/(caregiver)/circle')} style={styles.circulo} />
    );

    if (!esTelefono) return <View>{contenido}{accesoCirculo}</View>;
    return (
        <MarcoFigma>
            <View style={styles.pantalla}>
                <FondoAcceso id="fondoSolicitudes" colores={COLORES_FONDO} />
                <ScrollView onLayout={({ nativeEvent }) => setAltoVisible(nativeEvent.layout.height)} contentContainerStyle={styles.desplazable} showsVerticalScrollIndicator={false}>
                    <View style={{ minHeight: altoVisible, paddingTop: top + 9 }}>
                        {banner ? (
                            <View style={styles.aviso}>
                                <AlertBanner tone={banner.tone} title={banner.title} message={banner.message} onDismiss={() => setBanner(null)} />
                            </View>
                        ) : null}
                        {contenido}
                    </View>
                    {accesoCirculo}
                </ScrollView>
            </View>
        </MarcoFigma>
    );
};

// Medidas tomadas del marco de Figma de 390 × 844.
const styles = StyleSheet.create({
    pantalla: { flex: 1 },
    desplazable: { paddingHorizontal: 20, paddingBottom: spacing.xl },
    aviso: { marginBottom: spacing.md },
    cabecera: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    titulos: { flex: 1 },
    titulo: { fontSize: 23, lineHeight: 30, marginTop: -6, marginBottom: 2 },
    persona: { marginTop: 1 },
    fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 17, marginBottom: 5 },
    cambiarRol: { minHeight: 28, height: 28, flexDirection: 'row', gap: 3, borderWidth: 0, borderRadius: 14, paddingHorizontal: 13, backgroundColor: '#E6F2EE' },
    contador: { minWidth: 107, height: 28, marginRight: 8, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFBEB' },
    actividad: { minHeight: 177, gap: 6, marginTop: 18, paddingTop: 14, paddingLeft: 11, paddingRight: 19, paddingBottom: 20 },
    actividadTitulo: { marginLeft: 4, marginBottom: 6 },
    evento: { minHeight: 35, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: FIGMA_ACCESO.campo },
    eventoPositivo: { backgroundColor: '#E7F7EF' },
    circulo: { marginTop: 18 },
});
