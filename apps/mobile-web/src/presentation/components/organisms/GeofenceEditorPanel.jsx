import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MapPin, Pencil, Trash2 } from 'lucide-react-native';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Button } from '../atoms/Button.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { BotonPrincipalAcceso, BotonSuave, CampoAcceso, FIGMA_ACCESO, TarjetaAcceso } from '../molecules/AccesoUI.jsx';
export const RADIO_MINIMO = 50;
export const RADIO_MAXIMO = 10000;
const NIVELES = [
    { valor: 'safe', etiqueta: 'Segura', color: colors.vitalEmerald },
    { valor: 'caution', etiqueta: 'Precaución', color: colors.warmAmber },
    { valor: 'dangerous', etiqueta: 'Peligrosa', color: colors.empathyCoral },
];
const nivelDe = (valor) => NIVELES.find((n) => n.valor === valor) || NIVELES[1];
/**
 * Lista y formulario de geocercas. El borrador vive en la pantalla para que el mapa lo dibuje:
 * tocar el mapa cambia draft.latitude y draft.longitude.
 */
export const GeofenceEditorPanel = ({ zones, isDemo, draft, onChangeDraft, onSave, onDelete, onUseCurrentLocation, currentLocation, saving, error, }) => {
    const [confirmando, setConfirmando] = useState(null);
    const [avisoFormulario, setAvisoFormulario] = useState(null);
    const editar = (cambios) => {
        setAvisoFormulario(null);
        onChangeDraft({ ...draft, ...cambios });
    };
    const abrir = (zona) => {
        setConfirmando(null);
        setAvisoFormulario(null);
        onChangeDraft(zona);
    };
    const guardar = () => {
        const radio = Number(draft.radius_meters);
        if (!draft.name.trim())
            return setAvisoFormulario('Escribe un nombre para la zona.');
        if (!Number.isFinite(radio) || radio < RADIO_MINIMO || radio > RADIO_MAXIMO)
            return setAvisoFormulario(`El radio debe estar entre ${RADIO_MINIMO} y ${RADIO_MAXIMO} metros.`);
        return onSave({ ...draft, name: draft.name.trim(), radius_meters: radio });
    };
    return (<TarjetaAcceso>
      <View style={{ gap: 2 }}>
        <Typography variant="h2" color={FIGMA_ACCESO.textoFuerte}>Zonas guardadas</Typography>
        <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>
          {isDemo
            ? 'Estas zonas son de demostración. Al guardar un cambio pasan a ser tuyas.'
            : 'Zonas que tú marcaste como seguras o de riesgo.'}
        </Typography>
      </View>

      {draft ? (<View style={styles.form}>
          <CampoAcceso etiqueta="Nombre de la zona" value={draft.name} onChangeText={(name) => editar({ name })} placeholder="Ej. Casa de la abuela" maxLength={80}/>
          <View style={styles.levels} accessibilityRole="radiogroup">
            {NIVELES.map((nivel) => {
                const activo = draft.risk_level === nivel.valor;
                return (<Pressable key={nivel.valor} accessibilityRole="radio" accessibilityState={{ checked: activo }} accessibilityLabel={nivel.etiqueta} onPress={() => editar({ risk_level: nivel.valor })} style={[styles.level, activo && { borderColor: nivel.color, backgroundColor: colors.canvasBg }]}>
                  <View style={[styles.dot, { backgroundColor: nivel.color }]}/>
                  <Typography variant="caption" color={FIGMA_ACCESO.textoFuerte}>{nivel.etiqueta}</Typography>
                </Pressable>);
            })}
          </View>
          <CampoAcceso etiqueta="Radio en metros" value={String(draft.radius_meters)} onChangeText={(texto) => editar({ radius_meters: texto.replace(/\D/g, '') })} keyboardType="number-pad" maxLength={5}/>
          <View style={styles.location}>
            <MapPin size={16} color={colors.primaryTeal}/>
            <Typography variant="caption" color={FIGMA_ACCESO.textoSuave} style={{ flex: 1 }}>
              Toca el mapa para mover el centro. Ahora: {draft.latitude.toFixed(5)}, {draft.longitude.toFixed(5)}
            </Typography>
          </View>
          {currentLocation ? (<BotonSuave etiqueta="Usar mi última ubicación" onPress={onUseCurrentLocation}/>) : null}
          {avisoFormulario || error ? (<Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="assertive">{avisoFormulario || error}</Typography>) : null}
          <View style={styles.actions}>
            <BotonSuave etiqueta="Cancelar" deshabilitado={saving} onPress={() => abrir(null)} style={{ flex: 1 }}/>
            <View style={{ flex: 1 }}><BotonPrincipalAcceso etiqueta="Guardar zona" cargando={saving} onPress={guardar}/></View>
          </View>
        </View>) : (<>
          {zones.length === 0 ? (<Typography variant="body" color={FIGMA_ACCESO.textoSuave}>Todavía no tienes zonas configuradas.</Typography>) : null}
          {zones.map((zona) => (<View key={zona.zone_id} style={styles.zone}>
              <View style={styles.zoneRow}>
                <View style={[styles.dot, { backgroundColor: nivelDe(zona.risk_level).color }]}/>
                <View style={{ flex: 1 }}>
                  <Typography variant="bodyBold" color={FIGMA_ACCESO.textoFuerte}>{zona.name}</Typography>
                  <Typography variant="caption" color={FIGMA_ACCESO.textoSuave}>
                    {nivelDe(zona.risk_level).etiqueta} · {zona.radius_meters} m
                  </Typography>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${zona.name}`} onPress={() => abrir(zona)} style={styles.iconButton}>
                  <Pencil size={18} color={colors.primaryTeal}/>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Eliminar ${zona.name}`} onPress={() => setConfirmando(zona.zone_id)} style={styles.iconButton}>
                  <Trash2 size={18} color={colors.empathyCoral}/>
                </Pressable>
              </View>
              {confirmando === zona.zone_id ? (<View style={styles.actions}>
                  <BotonSuave etiqueta="Conservar" deshabilitado={saving} onPress={() => setConfirmando(null)} style={{ flex: 1 }}/>
                  <Button label="Sí, eliminar" variant="coral" loading={saving} onPress={() => onDelete(zona)} style={{ flex: 1 }}/>
                </View>) : null}
            </View>))}
          {error ? (<Typography variant="caption" color={colors.empathyCoral} accessibilityLiveRegion="assertive">{error}</Typography>) : null}
          <BotonPrincipalAcceso etiqueta="Agregar zona" onPress={() => {
                setConfirmando(null);
                onChangeDraft({ zone_id: null, name: '', risk_level: 'safe', radius_meters: 300, latitude: currentLocation?.latitude ?? zones[0]?.latitude ?? -0.1807, longitude: currentLocation?.longitude ?? zones[0]?.longitude ?? -78.4678 });
            }}/>
        </>)}
    </TarjetaAcceso>);
};
const styles = StyleSheet.create({
    form: { gap: spacing.md },
    levels: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    level: { flexGrow: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, borderRadius: radii.miniCard, borderWidth: 2, borderColor: colors.borderLight },
    dot: { width: 10, height: 10, borderRadius: 5 },
    location: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    actions: { flexDirection: 'row', gap: spacing.sm },
    zone: { gap: spacing.sm, paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
    zoneRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
