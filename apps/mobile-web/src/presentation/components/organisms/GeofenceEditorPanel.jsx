import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, MapPin } from 'lucide-react-native';
import { colors, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../atoms/Typography.jsx';
import { BotonPrincipalAcceso, CampoAcceso, FIGMA_ACCESO } from '../molecules/AccesoUI.jsx';

export const RADIO_MINIMO = 50;
export const RADIO_MAXIMO = 10000;
/** Radios del Figma 07B · Nueva zona. */
const RADIOS = [200, 400, 800];

/** Tipos de zona. Sólo la peligrosa avisa a la familia: así lo hace el backend de Rikuy. */
export const NIVELES_ZONA = Object.freeze([
  { valor: 'safe', etiqueta: 'Segura', detalle: 'Casa, colegio', color: colors.vitalEmerald, fondo: colors.mintTint },
  { valor: 'caution', etiqueta: 'Precaución', detalle: 'Solo en el mapa', color: colors.warmAmber, fondo: colors.amberTint },
  { valor: 'dangerous', etiqueta: 'Peligrosa', detalle: 'Avisa a tu familia', color: colors.empathyCoral, fondo: colors.coralTint },
]);
export const nivelZona = (valor) => NIVELES_ZONA.find((n) => n.valor === valor) || NIVELES_ZONA[1];

/**
 * Formulario de la pantalla 07B · Nueva zona (Integrante 2). Cinco bloques: nombre, tipo, radio,
 * centro y "Guardar zona". El centro es la ubicación de la pulsera en tiempo real (o el ya guardado al editar).
 * @param {{zona?: object|null, posicionActual?: {latitud: number, longitud: number, etiqueta?: string}|null,
 *   posicionEnVivo?: boolean, nombrePortadora?: string, guardando?: boolean, error?: string|null,
 *   onGuardar: (zona: object) => void}} props
 */
export const GeofenceEditorPanel = ({ zona = null, posicionActual = null, posicionEnVivo = false, nombrePortadora = 'Camila', guardando = false, error = null, onGuardar }) => {
  const editando = Boolean(zona);
  const [nombre, setNombre] = useState(zona?.name ?? '');
  const [nivel, setNivel] = useState(zona?.risk_level ?? 'safe');
  const [radio, setRadio] = useState(Number(zona?.radius_meters) || 400);
  // Al editar se conserva el centro guardado salvo que la persona elija la ubicación actual.
  const [usarActual, setUsarActual] = useState(!editando);
  const [aviso, setAviso] = useState(null);

  const radios = RADIOS.includes(radio) ? RADIOS : [...RADIOS, radio].sort((a, b) => a - b);
  const centro = usarActual
    ? (posicionActual ? { latitude: posicionActual.latitud, longitude: posicionActual.longitud } : null)
    : { latitude: zona.latitude, longitude: zona.longitude };

  const guardar = () => {
    if (!nombre.trim()) return setAviso('Escribe un nombre para la zona.');
    if (!centro) return setAviso(`Todavía no tenemos la ubicación de ${nombrePortadora}. Espera unos segundos.`);
    if (radio < RADIO_MINIMO || radio > RADIO_MAXIMO) return setAviso(`El radio debe estar entre ${RADIO_MINIMO} y ${RADIO_MAXIMO} m.`);
    setAviso(null);
    return onGuardar({ ...(zona ?? { zone_id: null }), name: nombre.trim(), risk_level: nivel, radius_meters: radio, ...centro });
  };

  const OpcionCentro = ({ activo, titulo, detalle, onPress }) => (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: activo }} accessibilityLabel={`${titulo}. ${detalle}`} style={[styles.centro, activo && editando && styles.centroActivo]}>
      <View style={styles.iconoCentro}><MapPin size={18} color={FIGMA_ACCESO.textoFuerte} /></View>
      <View style={styles.flex}>
        <Typography variant="bodyBold" color={FIGMA_ACCESO.textoFuerte}>{titulo}</Typography>
        <Typography variant="caption" color={FIGMA_ACCESO.textoSuave} numberOfLines={1}>{detalle}</Typography>
      </View>
      {activo && editando ? <Check size={18} color={FIGMA_ACCESO.acento} /> : null}
    </Pressable>
  );

  const detalleActual = posicionActual
    ? `${posicionActual.etiqueta || `${posicionActual.latitud.toFixed(5)}, ${posicionActual.longitud.toFixed(5)}`} · ${posicionEnVivo ? 'en vivo' : 'punto de prueba'}`
    : 'Buscando ubicación…';

  return (
    <View style={styles.raiz}>
      <CampoAcceso etiqueta="Nombre de la zona" value={nombre} onChangeText={(texto) => { setAviso(null); setNombre(texto); }} placeholder="Ej. Parque La Carolina" maxLength={80} />

      <View style={styles.grupo}>
        <Typography variant="body" color={FIGMA_ACCESO.textoSuave}>Tipo de zona</Typography>
        <View style={styles.fila} accessibilityRole="radiogroup">
          {NIVELES_ZONA.map((opcion) => {
            const activo = nivel === opcion.valor;
            return (
              <Pressable key={opcion.valor} onPress={() => setNivel(opcion.valor)} accessibilityRole="radio" accessibilityState={{ checked: activo }} accessibilityLabel={`${opcion.etiqueta}. ${opcion.detalle}`}
                style={[styles.tipo, activo && { borderColor: opcion.color, backgroundColor: opcion.fondo }]}>
                <View style={styles.filaTipo}>
                  <View style={[styles.punto, { backgroundColor: opcion.color }]} />
                  <Typography variant="bodyBold" color={FIGMA_ACCESO.textoFuerte} numberOfLines={1} style={styles.flex}>{opcion.etiqueta}</Typography>
                </View>
                <Typography variant="micro" color={FIGMA_ACCESO.textoSuave} numberOfLines={1}>{opcion.detalle}</Typography>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.grupo}>
        <Typography variant="body" color={FIGMA_ACCESO.textoSuave}>Radio de la zona</Typography>
        <View style={styles.fila} accessibilityRole="radiogroup">
          {radios.map((metros) => {
            const activo = radio === metros;
            return (
              <Pressable key={metros} onPress={() => setRadio(metros)} accessibilityRole="radio" accessibilityState={{ checked: activo }} accessibilityLabel={`${metros} metros`} style={[styles.radio, activo && styles.radioActivo]}>
                <Typography variant="bodyBold" color={activo ? colors.white : FIGMA_ACCESO.textoFuerte}>{`${metros} m`}</Typography>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.grupo} accessibilityRole="radiogroup">
        <Typography variant="body" color={FIGMA_ACCESO.textoSuave}>Centro de la zona</Typography>
        {editando ? <OpcionCentro activo={!usarActual} titulo="Centro guardado" detalle={`${zona.latitude.toFixed(5)}, ${zona.longitude.toFixed(5)}`} onPress={() => setUsarActual(false)} /> : null}
        <OpcionCentro activo={usarActual} titulo={`Ubicación actual de ${nombrePortadora}`} detalle={detalleActual} onPress={() => setUsarActual(true)} />
      </View>

      {aviso || error ? <Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="assertive">{aviso || error}</Typography> : null}
      <BotonPrincipalAcceso etiqueta="✓  Guardar zona" cargando={guardando} onPress={guardar} />
    </View>
  );
};

const styles = StyleSheet.create({
  raiz: { gap: spacing.lg },
  grupo: { gap: spacing.sm },
  fila: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  tipo: { flex: 1, minHeight: 60, gap: 2, padding: spacing.sm, borderRadius: 16, borderWidth: 1.5, borderColor: FIGMA_ACCESO.borde, backgroundColor: colors.white },
  filaTipo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  punto: { width: 9, height: 9, borderRadius: 5 },
  radio: { flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: FIGMA_ACCESO.borde, backgroundColor: colors.white },
  radioActivo: { backgroundColor: FIGMA_ACCESO.acento, borderColor: FIGMA_ACCESO.acento },
  centro: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 18, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: colors.white },
  centroActivo: { borderColor: FIGMA_ACCESO.acento },
  iconoCentro: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: FIGMA_ACCESO.menta },
});
