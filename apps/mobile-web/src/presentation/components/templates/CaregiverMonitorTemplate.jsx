import React from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, getViewportFormat, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { Typography } from '../atoms/Typography.jsx';
import { AlertBanner } from '../molecules/AlertBanner.jsx';
import { RoleSwitchPill } from '../molecules/RoleSwitchPill.jsx';
import { NavegacionFamiliar } from '../organisms/NavegacionFamiliar.jsx';
import { ResponsiveSidebarNav } from '../organisms/ResponsiveSidebarNav.jsx';
import { AsistenteOkeyKayraLauncher } from '../molecules/AsistenteOkeyKayraLauncher.jsx';
/**
 * Plantilla Cuidadora que presenta B1 Inicio/Guía en modo inmersivo y ubica el
 * lanzador Okey KAYRA en el encabezado de las demás rutas; recibe la navegación y dispara sus eventos.
 * encabezadoPropio: en el teléfono, la pantalla dibuja su encabezado, sus avisos y su desplazamiento (Figma "Solicitudes y avisos").
 */
export const CaregiverMonitorTemplate = ({ tabs, activeTab, onSelectTab, onSwitchRole, children, immersive = false, showAssistantLauncher = true, encabezadoPropio = false, showTopUtility = true, }) => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const isMobile = format === '9:16';
    const pantallaCompleta = encabezadoPropio && isMobile;
    const conMenuInferior = isMobile && !immersive;
    const bordes = ['left', 'right', !pantallaCompleta && 'top', !conMenuInferior && 'bottom'].filter(Boolean);
    const banner = useKayraStore((s) => s.banner);
    const setBanner = useKayraStore((s) => s.setBanner);
    const setSimulatorOpen = useKayraStore((s) => s.setSimulatorDrawerOpen);
    const caregiverId = useKayraStore((s) => s.snapshot.caregiver.unique_id);
    return (<SafeAreaView edges={bordes} style={styles.safe}>
      <View style={styles.root}>
        {!isMobile && !immersive ? (<ResponsiveSidebarNav tabs={tabs} activeKey={activeTab} onSelect={onSelectTab} role="caregiver" uniqueId={caregiverId} onSwitchRole={onSwitchRole} onOpenSimulator={() => setSimulatorOpen(true)}/>) : null}

        <View style={styles.mainColumn}>
          {!immersive && !pantallaCompleta && showTopUtility ? (
            <View style={styles.topUtility}>
              <View style={styles.topUtilityRow}>
                <Pressable onPress={() => setSimulatorOpen(true)} style={styles.simPill}>
                  <Typography variant="micro" color={colors.nightSlate}>⚡ Simulador IoT ESP32</Typography>
                </Pressable>
                {showAssistantLauncher ? (
                  <AsistenteOkeyKayraLauncher role="Cuidadora" style={styles.headerAssistantLauncher} />
                ) : null}
              </View>
              <View style={styles.topUtilityMeta}>
                {isMobile ? (<RoleSwitchPill currentRole="caregiver" onPress={onSwitchRole}/>) : (<Typography variant="caption" color={colors.mutedText}>
                    Formato {format} · Consola Familiar ({caregiverId})
                  </Typography>)}
              </View>
            </View>
          ) : null}

          {immersive || pantallaCompleta ? (
            <View style={styles.immersiveContent}>{children}</View>
          ) : (
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              {banner ? (<AlertBanner tone={banner.tone} title={banner.title} message={banner.message} onDismiss={() => setBanner(null)}/>) : null}
              <View style={[
                styles.gridContainer,
                format === '16:9' && styles.desktopGrid,
              ]}>
                {children}
              </View>
            </ScrollView>
          )}

          {conMenuInferior ? (<NavegacionFamiliar tabs={tabs} activeKey={activeTab} onSelect={onSelectTab}/>) : null}
        </View>
      </View>
    </SafeAreaView>);
};
const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.canvasBg,
    },
    root: {
        flex: 1,
        flexDirection: 'row',
    },
    mainColumn: {
        flex: 1,
        position: 'relative',
    },
    immersiveContent: {
        flex: 1,
    },
    topUtility: {
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderLight,
    },
    topUtilityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        flexWrap: 'wrap',
    },
    topUtilityMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: spacing.sm,
    },
    headerAssistantLauncher: {
        minHeight: 34,
        marginLeft: 'auto',
        paddingHorizontal: spacing.sm,
        gap: spacing.xs,
        backgroundColor: colors.mintTint,
        borderColor: '#99F6E4',
        shadowOpacity: 0,
        elevation: 0,
    },
    simPill: {
        backgroundColor: colors.amberTint,
        borderColor: '#FDE68A',
        borderWidth: 1,
        borderRadius: radii.pill,
        paddingHorizontal: spacing.md,
        paddingVertical: 7,
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        padding: spacing.lg,
        gap: spacing.lg,
        paddingBottom: spacing.xxl,
    },
    gridContainer: {
        gap: spacing.lg,
    },
    desktopGrid: {
        maxWidth: 1180,
        width: '100%',
        alignSelf: 'center',
        gap: spacing.lg,
    },
});
