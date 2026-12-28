import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, RadialGradient, Rect, Stop, Text as SvgText, } from 'react-native-svg';
import { MapPin, ShieldCheck, AlertTriangle } from 'lucide-react-native';
import { crearProyeccion } from '../../../domain/safety/proyeccionMapa.js';
import { evaluarRiesgoGeocerca } from '../../../domain/safety/services.js';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { Typography } from '../atoms/Typography.jsx';
import { TarjetaAcceso } from '../molecules/AccesoUI.jsx';
const ANCHO = 360;
const ALTO = 220;
const COLOR_ZONA = {
    safe: { borde: '#10B981', texto: '#047857', relleno: 'url(#safeZoneGrad)' },
    caution: { borde: '#F59E0B', texto: '#B45309', relleno: 'url(#cautionZoneGrad)' },
    dangerous: { borde: '#E11D48', texto: '#BE123C', relleno: 'url(#dangerZoneGrad)' },
};
const colorDe = (zone) => COLOR_ZONA[zone.risk_level] || COLOR_ZONA.caution;
/**
 * Mapa vectorial de geocercas con react-native-svg: igual en Expo Go y en Web, sin claves de API.
 * Con draftZone y onPickPoint entra en modo edición: dibuja el borrador y cada toque devuelve su coordenada.
 */
export const InteractiveGeoMap = ({ telemetry, geofences, watchdogStatus, carrierName = 'Camila', draftZone = null, onPickPoint, }) => {
    const [selectedZone, setSelectedZone] = useState(null);
    const [mapWidth, setMapWidth] = useState(ANCHO);
    const risk = evaluarRiesgoGeocerca(telemetry.latitude, telemetry.longitude, geofences);
    const signalLost = watchdogStatus === 'signal_lost';
    // El borrador no cambia el encuadre: así el mapa no se mueve bajo el dedo al elegir el centro.
    const projection = crearProyeccion({ puntos: [telemetry, ...geofences], ancho: ANCHO, alto: ALTO });
    const carrierPos = projection.aPunto(telemetry.latitude, telemetry.longitude);
    const zones = draftZone ? geofences.filter((zone) => zone.zone_id !== draftZone.zone_id) : geofences;
    const status = signalLost
        ? { label: 'Última ubicación guardada', tone: 'amber' }
        : risk.risk === 'dangerous'
            ? { label: 'Zona peligrosa', tone: 'coral' }
            : risk.risk === 'safe'
                ? { label: 'Zona segura', tone: 'emerald' }
                : { label: 'Fuera de zonas seguras', tone: 'amber' };
    const markerColor = signalLost ? '#F59E0B' : risk.risk === 'dangerous' ? '#E11D48' : '#0F766E';
    const handlePick = ({ nativeEvent }) => {
        const touchX = nativeEvent.locationX ?? nativeEvent.offsetX;
        const touchY = nativeEvent.locationY ?? nativeEvent.offsetY;
        if (!Number.isFinite(touchX) || !Number.isFinite(touchY))
            return;
        // El SVG conserva su proporción y queda centrado dentro del recuadro.
        const scale = Math.min(mapWidth / ANCHO, 1);
        const x = (touchX - (mapWidth - ANCHO * scale) / 2) / scale;
        const y = (touchY - (ALTO - ALTO * scale) / 2) / scale;
        onPickPoint(projection.aCoordenada(Math.max(0, Math.min(ANCHO, x)), Math.max(0, Math.min(ALTO, y))));
    };
    const renderZone = (zone, isDraft = false) => {
        const p = projection.aPunto(zone.latitude, zone.longitude);
        const palette = colorDe(zone);
        const radiusPx = Math.max(6, (Number(zone.radius_meters) || 0) * projection.pixelesPorMetro);
        return (<React.Fragment key={isDraft ? 'borrador' : zone.zone_id}>
                <Circle cx={p.x} cy={p.y} r={radiusPx} fill={palette.relleno} stroke={palette.borde} strokeWidth={isDraft || selectedZone?.zone_id === zone.zone_id ? 3 : 1.8} strokeDasharray={isDraft || zone.risk_level !== 'safe' ? '5 4' : undefined}/>
                {isDraft ? <Circle cx={p.x} cy={p.y} r={4} fill={palette.borde}/> : null}
                <SvgText x={Math.max(50, Math.min(ANCHO - 50, p.x))} y={Math.min(ALTO - 6, p.y + radiusPx + 11)} fontSize="9.5" fontWeight="600" fill={palette.texto} textAnchor="middle">
                  {(zone.name || 'Nueva zona').split('·')[0].trim().slice(0, 28)}
                </SvgText>
              </React.Fragment>);
    };
    return (<TarjetaAcceso style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <MapPin size={18} color={colors.primaryTeal}/>
          <Typography variant="h3" color={colors.nightSlate}>
            Mapa de zonas
          </Typography>
        </View>
        <BadgePill label={status.label} tone={status.tone}/>
      </View>

      <View style={styles.svgBox} onLayout={(e) => setMapWidth(e.nativeEvent.layout.width)}>
        <Svg width="100%" height={220} viewBox="0 0 360 220">
          <Defs>
            <RadialGradient id="safeZoneGrad" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#10B981" stopOpacity="0.32"/>
              <Stop offset="100%" stopColor="#10B981" stopOpacity="0.06"/>
            </RadialGradient>
            <RadialGradient id="dangerZoneGrad" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#E11D48" stopOpacity="0.32"/>
              <Stop offset="100%" stopColor="#E11D48" stopOpacity="0.08"/>
            </RadialGradient>
            <RadialGradient id="cautionZoneGrad" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.36"/>
              <Stop offset="100%" stopColor="#F59E0B" stopOpacity="0.08"/>
            </RadialGradient>
          </Defs>

          {/* Fondo mapa urbano estilizado */}
          <Rect x="0" y="0" width="360" height="220" rx="16" fill="#F0FDFA"/>
          {[40, 80, 120, 160, 200, 240, 280, 320].map((gx) => (<Line key={`vx-${gx}`} x1={gx} y1={0} x2={gx} y2={220} stroke="#CCFBF1" strokeWidth="1"/>))}
          {[40, 80, 120, 160, 200].map((gy) => (<Line key={`hy-${gy}`} x1={0} y1={gy} x2={360} y2={gy} stroke="#CCFBF1" strokeWidth="1"/>))}

          {zones.map((zone) => renderZone(zone))}
          {draftZone ? renderZone(draftZone, true) : null}

          {/* Posición de la Portadora */}
          <Circle cx={carrierPos.x} cy={carrierPos.y} r="16" fill={markerColor} fillOpacity="0.24"/>
          <Circle cx={carrierPos.x} cy={carrierPos.y} r="8.5" fill={markerColor} stroke="#FFFFFF" strokeWidth="2.5"/>
          <SvgText x={carrierPos.x} y={carrierPos.y - 14} fontSize="10.5" fontWeight="700" fill="#0B2926" textAnchor="middle">
            {carrierName} · {telemetry.heart_rate_bpm} lpm
          </SvgText>
        </Svg>
        {draftZone && onPickPoint ? (<Pressable accessibilityLabel="Tocar el mapa para ubicar la zona" onPress={handlePick} style={StyleSheet.absoluteFill}/>) : null}
      </View>

      <View style={styles.zoneSelector} accessibilityLabel="Seleccionar geocerca">
        {geofences.map((zone) => {
            const selected = selectedZone?.zone_id === zone.zone_id;
            return (
              <Pressable
                key={zone.zone_id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setSelectedZone(selected ? null : zone)}
                style={[styles.zoneButton, selected && styles.zoneButtonSelected]}
              >
                <View style={[styles.zoneButtonDot, { backgroundColor: colorDe(zone).borde }]} />
                <Typography variant="micro" color={colors.nightSlate}>
                  {zone.name}
                </Typography>
              </Pressable>
            );
        })}
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendChip}>
          <ShieldCheck size={14} color={colors.vitalEmerald}/>
          <Typography variant="caption" color={colors.nightSlate}>
            {selectedZone
            ? `${selectedZone.name} (${selectedZone.radius_meters}m)`
            : telemetry.location_label}
          </Typography>
        </View>

        <View style={styles.legendDots}>
          <View style={styles.dotItem}>
            <View style={[styles.dot, { backgroundColor: colors.vitalEmerald }]}/>
            <Typography variant="micro" color={colors.mutedText}>
              Segura
            </Typography>
          </View>
          <View style={styles.dotItem}>
            <View style={[styles.dot, { backgroundColor: colors.warmAmber }]}/>
            <Typography variant="micro" color={colors.mutedText}>
              Precaución
            </Typography>
          </View>
          <View style={styles.dotItem}>
            <View style={[styles.dot, { backgroundColor: colors.empathyCoral }]}/>
            <Typography variant="micro" color={colors.mutedText}>
              Peligrosa
            </Typography>
          </View>
        </View>
      </View>

      {risk.risk === 'dangerous' ? (<View style={styles.warnRow}>
          <AlertTriangle size={15} color="#B45309"/>
          <Typography variant="caption" color="#B45309">
            {signalLost ? 'La última ubicación guardada está' : `${carrierName} está`} en una zona marcada como peligrosa.
          </Typography>
        </View>) : null}
    </TarjetaAcceso>);
};
const styles = StyleSheet.create({
    container: {
        gap: spacing.sm,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    svgBox: {
        borderRadius: radii.card,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#CCFBF1',
    },
    zoneSelector: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.xs,
    },
    zoneButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: colors.borderLight,
        backgroundColor: colors.surface,
    },
    zoneButtonSelected: {
        borderColor: colors.primaryTeal,
        backgroundColor: colors.mintTint,
    },
    zoneButtonDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
    },
    legendRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },
    legendChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    legendDots: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    dotItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    warnRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.amberTint,
        padding: spacing.sm,
        borderRadius: radii.miniCard,
    },
});
