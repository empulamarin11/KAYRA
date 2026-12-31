import React from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { AlertBanner } from '../molecules/AlertBanner.jsx';
import { AsistenteOkeyKayraLauncher } from '../molecules/AsistenteOkeyKayraLauncher.jsx';
import { NavegacionFamiliar } from '../organisms/NavegacionFamiliar.jsx';
import { ResponsiveSidebarNav } from '../organisms/ResponsiveSidebarNav.jsx';

/**
 * Plantilla de la portadora.
 * encabezadoPropio: en el teléfono, la pantalla dibuja su encabezado, sus avisos y su desplazamiento (Figma "Mi ruta segura").
 */
export const CarrierMobileTemplate = ({
                                          tabs,
                                          activeTab,
                                          onSelectTab,
                                          onSwitchRole,
                                          children,
                                          immersive = false,
                                          showAssistantLauncher = true,
                                          encabezadoPropio = false,
                                          fondoMenu,
                                      }) => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const isMobile = format === '9:16';
    const pantallaCompleta = encabezadoPropio && isMobile;
    const conMenuInferior = isMobile && !immersive;
    const bordes = ['left', 'right', !pantallaCompleta && 'top', !conMenuInferior && 'bottom'].filter(Boolean);
    const banner = useKayraStore((s) => s.banner);
    const setBanner = useKayraStore((s) => s.setBanner);
    const setSimulatorOpen = useKayraStore((s) => s.setSimulatorDrawerOpen);
    const carrierId = useKayraStore((s) => s.snapshot.carrier.unique_id);

    return (
        <SafeAreaView edges={bordes} style={styles.safe}>
            <View style={styles.root}>
                {!isMobile && !immersive ? (
                    <ResponsiveSidebarNav
                        tabs={tabs}
                        activeKey={activeTab}
                        onSelect={onSelectTab}
                        role="carrier"
                        uniqueId={carrierId}
                        onSwitchRole={onSwitchRole}
                        onOpenSimulator={() => setSimulatorOpen(true)}
                    />
                ) : null}

                <View style={styles.mainColumn}>
                    {!immersive && !pantallaCompleta && showAssistantLauncher ? (
                        <View style={styles.topUtility}>
                            <View style={styles.topUtilityRow}>
                                <AsistenteOkeyKayraLauncher
                                    role="Portadora"
                                    style={styles.headerAssistantLauncher}
                                />
                            </View>
                        </View>
                    ) : null}

                    {immersive || pantallaCompleta ? (
                        <View style={styles.immersiveContent}>{children}</View>
                    ) : (
                        <ScrollView
                            style={styles.scroll}
                            contentContainerStyle={styles.scrollContent}
                            showsVerticalScrollIndicator={false}
                        >
                            {banner ? (
                                <AlertBanner
                                    tone={banner.tone}
                                    title={banner.title}
                                    message={banner.message}
                                    onDismiss={() => setBanner(null)}
                                />
                            ) : null}
                            <View
                                style={[
                                    styles.gridContainer,
                                    format === '1:1' && styles.tabletGrid,
                                    format === '16:9' && styles.desktopGrid,
                                ]}
                            >
                                {children}
                            </View>
                        </ScrollView>
                    )}

                    {conMenuInferior ? (
                        <NavegacionFamiliar tabs={tabs} activeKey={activeTab} onSelect={onSelectTab} fondo={fondoMenu} />
                    ) : null}
                </View>
            </View>
        </SafeAreaView>
    );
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
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderLight,
    },
    topUtilityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: spacing.sm,
        flexWrap: 'wrap',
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