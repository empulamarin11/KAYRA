import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Rect, Stop, Text as SvgText, } from 'react-native-svg';
import { MapPin, ShieldCheck, AlertTriangle } from 'lucide-react-native';
import { evaluarRiesgoGeocerca } from '../../../domain/safety/services.js';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { CardSurface } from '../atoms/CardSurface.jsx';
import { Typography } from '../atoms/Typography.jsx';
/**
 * Vector interactive GeoMap built with react-native-svg.
 * Works 100% identically in Expo Go (iOS/Android) and React Native Web without API keys.
 */
export const InteractiveGeoMap = ({ telemetry, geofences, watchdogStatus, carrierName = 'Camila', }) => {
    const [selectedZone, setSelectedZone] = useState(null);
    const risk = evaluarRiesgoGeocerca(telemetry.latitude, telemetry.longitude, geofences);
    // Project Quito demo coordinates onto 360x220 SVG viewport
    const projectPoint = (lat, lon) => {
        const minLat = -0.194;
        const maxLat = -0.168;
        const minLon = -78.498;
        const maxLon = -78.462;
        const x = ((lon - minLon) / (maxLon - minLon)) * 320 + 20;
        const y = (1 - (lat - minLat) / (maxLat - minLat)) * 180 + 20;
        return {
            x: Math.max(24, Math.min(336, x)),
            y: Math.max(24, Math.min(196, y)),
        };
    };
    const carrierPos = projectPoint(telemetry.latitude, telemetry.longitude);
    const homePos = projectPoint(-0.1725, -78.481);
    const campusPos = projectPoint(-0.1807, -78.4678);
    return (<CardSurface radius="feature" padding={spacing.md} style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <MapPin size={18} color={colors.primaryTeal}/>
          <Typography variant="h3" color={colors.nightSlate}>
            Mapa Vectorial en Vivo · RIKUY
          </Typography>
        </View>
        <BadgePill label={watchdogStatus === 'signal_lost'
            ? 'Última ubicación guardada'
            : risk.risk === 'dangerous'
                ? 'Sector de precaución'
                : 'Zona Segura'} tone={watchdogStatus === 'signal_lost' || risk.risk === 'dangerous'
            ? 'amber'
            : 'emerald'}/>
      </View>

      <View style={styles.svgBox}>
        <Svg width="100%" height={220} viewBox="0 0 360 220">
          <Defs>
            <RadialGradient id="safeZoneGrad" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#10B981" stopOpacity="0.32"/>
              <Stop offset="100%" stopColor="#10B981" stopOpacity="0.06"/>
            </RadialGradient>
            <RadialGradient id="dangerZoneGrad" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.36"/>
              <Stop offset="100%" stopColor="#E11D48" stopOpacity="0.08"/>
            </RadialGradient>
          </Defs>

          {/* Fondo mapa urbano estilizado */}
          <Rect x="0" y="0" width="360" height="220" rx="16" fill="#F0FDFA"/>
          {[40, 80, 120, 160, 200, 240, 280, 320].map((gx) => (<Line key={`vx-${gx}`} x1={gx} y1={0} x2={gx} y2={220} stroke="#CCFBF1" strokeWidth="1"/>))}
          {[40, 80, 120, 160, 200].map((gy) => (<Line key={`hy-${gy}`} x1={0} y1={gy} x2={360} y2={gy} stroke="#CCFBF1" strokeWidth="1"/>))}

          {/* Avenidas principales estilizadas */}
          <Path d="M 15 170 Q 150 130 345 75" stroke="#CBD5E1" strokeWidth="5" fill="none" strokeLinecap="round"/>
          <Path d="M 85 15 Q 115 110 175 205" stroke="#CBD5E1" strokeWidth="4" fill="none" strokeLinecap="round"/>

          {/* Geocercas interactivas */}
          {geofences.map((zone) => {
            const p = projectPoint(zone.latitude, zone.longitude);
            const isDanger = zone.risk_level === 'dangerous';
            const radiusPx = Math.max(28, Math.min(54, zone.radius_meters / 12));
            return (<React.Fragment key={zone.zone_id}>
                <Circle cx={p.x} cy={p.y} r={radiusPx} fill={isDanger ? 'url(#dangerZoneGrad)' : 'url(#safeZoneGrad)'} stroke={isDanger ? '#F59E0B' : '#10B981'} strokeWidth="1.8" strokeDasharray={isDanger ? '5 4' : undefined}/>
                <SvgText x={p.x} y={p.y + radiusPx + 11} fontSize="9.5" fontWeight="600" fill={isDanger ? '#B45309' : '#047857'} textAnchor="middle">
                  {zone.name.split('·')[0].trim()}
                </SvgText>
              </React.Fragment>);
        })}

          {/* Ruta punteada de acompañamiento */}
          <Path d={`M ${homePos.x} ${homePos.y} Q ${(homePos.x + campusPos.x) / 2} ${homePos.y + 18} ${campusPos.x} ${campusPos.y} T ${carrierPos.x} ${carrierPos.y}`} stroke="#0F766E" strokeWidth="2.8" strokeDasharray="6 5" fill="none" strokeLinecap="round"/>

          {/* Marcador en vivo de Camila */}
          <Circle cx={carrierPos.x} cy={carrierPos.y} r="16" fill={watchdogStatus === 'signal_lost'
            ? 'rgba(245,158,11,0.28)'
            : risk.risk === 'dangerous'
                ? 'rgba(225,29,72,0.24)'
                : 'rgba(15,118,110,0.24)'}/>
          <Circle cx={carrierPos.x} cy={carrierPos.y} r="8.5" fill={watchdogStatus === 'signal_lost'
            ? '#F59E0B'
            : risk.risk === 'dangerous'
                ? '#E11D48'
                : '#0F766E'} stroke="#FFFFFF" strokeWidth="2.5"/>
          <SvgText x={carrierPos.x} y={carrierPos.y - 14} fontSize="10.5" fontWeight="700" fill="#0B2926" textAnchor="middle">
            {carrierName} · {telemetry.heart_rate_bpm} lpm
          </SvgText>
        </Svg>
      </View>

      <View style={styles.zoneSelector} accessibilityLabel="Seleccionar geocerca">
        {geofences.map((zone) => {
            const selected = selectedZone?.zone_id === zone.zone_id;
            const danger = zone.risk_level === 'dangerous';
            return (
              <Pressable
                key={zone.zone_id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setSelectedZone(zone)}
                style={[styles.zoneButton, selected && styles.zoneButtonSelected]}
              >
                <View style={[styles.zoneButtonDot, { backgroundColor: danger ? colors.warmAmber : colors.vitalEmerald }]} />
                <Typography variant="micro" color={colors.nightSlate}>
                  {zone.name}
                </Typography>
              </Pressable>
            );
        })}
      </View>

      <View style={styles.legendRow}>
        <Pressable onPress={() => setSelectedZone(geofences[0] || null)} style={styles.legendChip}>
          <ShieldCheck size={14} color={colors.vitalEmerald}/>
          <Typography variant="caption" color={colors.nightSlate}>
            {selectedZone
            ? `${selectedZone.name} (${selectedZone.radius_meters}m)`
            : telemetry.location_label}
          </Typography>
        </Pressable>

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
        </View>
      </View>

      {risk.risk === 'dangerous' ? (<View style={styles.warnRow}>
          <AlertTriangle size={15} color="#B45309"/>
          <Typography variant="caption" color="#B45309">
            Sector de precaución detectado: monitoreo reforzado cada 15s.
          </Typography>
        </View>) : null}
    </CardSurface>);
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
