import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MapPin, Plus, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react-native';
import { NIVEL_RIESGO } from '../../../domain/safety/valueObjects.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { Button } from '../../components/atoms/Button.jsx';
import { Typography } from '../../components/atoms/Typography.jsx';
import { BotonPrincipalAcceso, BotonSuave, FIGMA_ACCESO } from '../../components/molecules/AccesoUI.jsx';
import { GeofenceEditorPanel, nivelZona } from '../../components/organisms/GeofenceEditorPanel.jsx';
import { PantallaAtmosfera } from '../../components/templates/PantallaAtmosfera.jsx';
import { useGeofences } from '../../hooks/useGeofences.js';
import { usePortadoraActiva } from '../../hooks/usePortadoraActiva.js';
import { useRutaSegura } from '../../hooks/useRutaSegura.js';

/** Sólo la zona peligrosa genera aviso a la familia (así lo hace el backend de Rikuy). */
const conAviso = (zona) => zona.risk_level === 'dangerous';

/** Píldora de estado: dónde está la Portadora ahora, según la ubicación en vivo y el dominio. */
const estadoActual = (ruta, nombre) => {
  if (!ruta?.posicion) return { texto: `Buscando la ubicación de ${nombre}…`, fondo: colors.amberTint, color: '#92400E', Icono: MapPin };
  if (ruta.continuidad?.sinSenal) return { texto: 'Sin señal · última ubicación conocida', fondo: colors.amberTint, color: '#92400E', Icono: MapPin };
  const zona = ruta.riesgo?.geocerca;
  if (!zona) return { texto: `${nombre} está fuera de sus zonas`, fondo: colors.amberTint, color: '#92400E', Icono: MapPin };
  if (ruta.riesgo.nivel === NIVEL_RIESGO.PELIGROSA) return { texto: `${nombre} está en zona peligrosa · ${zona.nombre}`, fondo: colors.coralTint, color: '#BE123C', Icono: ShieldAlert };
  if (ruta.riesgo.nivel === NIVEL_RIESGO.SEGURA) return { texto: `${nombre} está en Zona segura · ${zona.nombre}`, fondo: FIGMA_ACCESO.menta, color: FIGMA_ACCESO.acento, Icono: ShieldCheck };
  return { texto: `${nombre} está en sector de precaución · ${zona.nombre}`, fondo: colors.amberTint, color: '#92400E', Icono: MapPin };
};

/**
 * Pantallas 07 · Zonas seguras y 07B · Nueva zona (Integrante 2), sobre lo que hizo Jordan.
 * 07 tiene 5 bloques: título, dónde está ahora (en vivo), lista de zonas, aviso y "Nueva zona".
 * Las zonas se guardan con useGeofences (/safety/geofences, la misma tabla que lee Rikuy).
 */
export const GeofencesScreen = () => {
  const router = useRouter();
  const carrier = useKayraStore((s) => s.snapshot.carrier);
  const nombre = carrier.full_name.split(' ')[0];
  const { portadoraId } = usePortadoraActiva();
  const { zonas, sonDemo, guardando, error, guardar } = useGeofences(portadoraId);
  const { ruta, actualizar } = useRutaSegura();
  // null = lista (07); 'nueva' o una zona = formulario (07B).
  const [editando, setEditando] = useState(null);
  const [porBorrar, setPorBorrar] = useState(null);

  const guardarZona = async (zona) => {
    const siguientes = zona.zone_id ? zonas.map((z) => (z.zone_id === zona.zone_id ? zona : z)) : [...zonas, zona];
    if (await guardar(siguientes)) {
      setEditando(null);
      actualizar();
    }
  };
  const borrarZona = async (zona) => {
    if (await guardar(zonas.filter((z) => z.zone_id !== zona.zone_id))) {
      setPorBorrar(null);
      actualizar();
    }
  };

  if (editando) {
    const zona = editando === 'nueva' ? null : editando;
    return (
      <PantallaAtmosfera id="atmosferaNuevaZona" titulo={zona ? 'Editar zona' : 'Nueva zona'} subtitulo="" conMarca volverA="Zonas seguras" onVolver={() => setEditando(null)}>
        <GeofenceEditorPanel
          zona={zona}
          posicionActual={ruta?.posicion ?? null}
          posicionEnVivo={Boolean(ruta?.enVivo)}
          nombrePortadora={nombre}
          guardando={guardando}
          error={error}
          onGuardar={guardarZona}
        />
      </PantallaAtmosfera>
    );
  }

  const estado = estadoActual(ruta, nombre);
  return (
    <PantallaAtmosfera id="atmosferaZonas" titulo="Zonas seguras" subtitulo="" conMarca volverA="Cápsula" onVolver={() => (router.canGoBack() ? router.back() : router.replace('/(carrier)/route'))}>
      <View style={[styles.estado, { backgroundColor: estado.fondo }]} accessibilityLiveRegion="polite">
        <estado.Icono size={18} color={estado.color} />
        <Typography variant="bodyBold" color={estado.color} style={styles.flex} numberOfLines={2}>{estado.texto}</Typography>
      </View>

      <View style={styles.lista}>
        <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>{`Tus zonas · ${zonas.length}${sonDemo ? ' (de ejemplo)' : ''}`}</Typography>
        {zonas.length === 0 ? <Typography variant="body" color={FIGMA_ACCESO.textoSuave}>Todavía no tienes zonas. Crea la primera.</Typography> : null}
        {zonas.map((zona) => {
          const nivel = nivelZona(zona.risk_level);
          const confirmando = porBorrar === zona.zone_id;
          return (
            <View key={zona.zone_id} style={styles.tarjeta}>
              <View style={styles.fila}>
                <Pressable onPress={() => setEditando(zona)} accessibilityRole="button" accessibilityLabel={`Editar ${zona.name}`} style={styles.filaTocable}>
                  <View style={[styles.icono, { backgroundColor: nivel.fondo }]}><MapPin size={18} color={FIGMA_ACCESO.textoFuerte} /></View>
                  <View style={styles.flex}>
                    <Typography variant="bodyBold" color={FIGMA_ACCESO.textoFuerte} numberOfLines={1}>{zona.name}</Typography>
                    <Typography variant="caption" color={FIGMA_ACCESO.textoSuave} numberOfLines={1}>{`Radio ${zona.radius_meters} m${conAviso(zona) ? ' · avisa' : ''}`}</Typography>
                  </View>
                  <View style={[styles.pildora, { backgroundColor: nivel.fondo }]}>
                    <View style={[styles.punto, { backgroundColor: nivel.color }]} />
                    <Typography variant="micro" color={FIGMA_ACCESO.textoFuerte}>{nivel.etiqueta}</Typography>
                  </View>
                </Pressable>
                <Pressable onPress={() => setPorBorrar(confirmando ? null : zona.zone_id)} accessibilityRole="button" accessibilityLabel={`Eliminar ${zona.name}`} style={styles.borrar}>
                  <Trash2 size={18} color={FIGMA_ACCESO.textoFuerte} />
                </Pressable>
              </View>
              {confirmando ? (
                <View style={styles.fila}>
                  <BotonSuave etiqueta="Conservar" deshabilitado={guardando} onPress={() => setPorBorrar(null)} style={styles.flex} />
                  <Button label="Sí, eliminar" variant="coral" loading={guardando} onPress={() => borrarZona(zona)} style={styles.flex} />
                </View>
              ) : null}
            </View>
          );
        })}
        {error ? <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="assertive">{error}</Typography> : null}
      </View>

      <View style={styles.pie}>
        <Typography variant="caption" color={FIGMA_ACCESO.textoSuave} align="center">
          {sonDemo ? 'Son zonas de ejemplo: al guardar un cambio pasan a ser tuyas.' : `Avisamos a tu familia si ${nombre} entra a una zona peligrosa.`}
        </Typography>
        <View style={styles.botonNueva}>
          <BotonPrincipalAcceso etiqueta="+  Nueva zona" onPress={() => { setPorBorrar(null); setEditando('nueva'); }} />
        </View>
      </View>
    </PantallaAtmosfera>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  estado: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderRadius: 18 },
  lista: { gap: spacing.sm },
  tarjeta: { gap: spacing.sm, padding: spacing.md, borderRadius: 20, backgroundColor: colors.white, shadowColor: '#0F766E', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  filaTocable: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icono: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pildora: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
  punto: { width: 7, height: 7, borderRadius: 4 },
  borrar: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F4' },
  pie: { gap: spacing.md, marginTop: spacing.sm, marginBottom: spacing.xl },
  botonNueva: { width: '100%' },
});
