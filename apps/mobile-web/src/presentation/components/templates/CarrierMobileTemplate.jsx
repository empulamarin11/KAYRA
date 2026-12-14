import React from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, getViewportFormat, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { Typography } from '../atoms/Typography.jsx';
import { AlertBanner } from '../molecules/AlertBanner.jsx';
import { RoleSwitchPill } from '../molecules/RoleSwitchPill.jsx';
import { BottomNavigationBar } from '../organisms/BottomNavigationBar.jsx';
import { ResponsiveSidebarNav } from '../organisms/ResponsiveSidebarNav.jsx';
import { AsistenteOkeyKayraLauncher } from '../molecules/AsistenteOkeyKayraLauncher.jsx';
/**
 * Plantilla Portadora que abre las rutas de assistant en modo inmersivo A1 y oculta
 * navegación ajena al marco; fuera de A1 muestra el lanzador flotante que dispara navegación.
 */
export const CarrierMobileTemplate = ({ tabs, activeTab, onSelectTab, onSwitchRole, children, immersive = false, showAssistantLauncher = true, }) => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const isMobile = format === '9:16';
    const banner = useKayraStore((s) => s.banner);
    const setBanner = useKayraStore((s) => s.setBanner);
    const setSimulatorOpen = useKayraStore((s) => s.setSimulatorDrawerOpen);
    const carrierId = useKayraStore((s) => s.snapshot.carrier.unique_id);
    return (<SafeAreaView style={styles.safe}>
      <View style={styles.root}>
        {!isMobile && !immersive ? (<ResponsiveSidebarNav tabs={tabs} activeKey={activeTab} onSelect={onSelectTab} role="carrier" uniqueId={carrierId} onSwitchRole={onSwitchRole} onOpenSimulator={() => setSimulatorOpen(true)}/>) : null}

        <View style={styles.mainColumn}>
          {!immersive ? (
            <View style={styles.topUtility}>
              <Pressable onPress={() => setSimulatorOpen(true)} style={styles.simPill}>
                <Typography variant="micro" color={colors.nightSlate}>⚡ Simulador IoT ESP32</Typography>
              </Pressable>
              {isMobile ? (<RoleSwitchPill currentRole="carrier" onPress={onSwitchRole}/>) : (<Typography variant="caption" color={colors.mutedText}>
                  Formato {format} · Vista Portadora ({carrierId})
                </Typography>)}
            </View>
          ) : null}

          {immersive ? (
            <View style={styles.immersiveContent}>{children}</View>
          ) : (
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              {banner ? (<AlertBanner tone={banner.tone} title={banner.title} message={banner.message} onDismiss={() => setBanner(null)}/>) : null}
              <View style={[
                styles.gridContainer,
                format === '1:1' && styles.tabletGrid,
                format === '16:9' && styles.desktopGrid,
              ]}>
                {children}
              </View>
            </ScrollView>
          )}

          {showAssistantLauncher && !immersive ? (
            <AsistenteOkeyKayraLauncher role="Portadora" style={[styles.assistantLauncher, isMobile && styles.mobileAssistantLauncher]} />
          ) : null}
          {isMobile && !immersive ? (<BottomNavigationBar tabs={tabs} activeKey={activeTab} onSelect={onSelectTab}/>) : null}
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
    assistantLauncher: {
        position: 'absolute',
        right: spacing.lg,
        bottom: spacing.lg,
        zIndex: 20,
    },
    mobileAssistantLauncher: {
        bottom: 82,
    },
    topUtility: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderLight,
        gap: spacing.sm,
        flexWrap: 'wrap',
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
    tabletGrid: {
        gap: spacing.lg,
    },
    desktopGrid: {
        maxWidth: 1180,
        width: '100%',
        alignSelf: 'center',
        gap: spacing.lg,
    },
});
