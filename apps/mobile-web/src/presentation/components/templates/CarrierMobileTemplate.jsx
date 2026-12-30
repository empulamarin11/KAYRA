import React from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, getViewportFormat, spacing } from '../../../infrastructure/theme/tokens.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { BottomNavigationBar } from '../organisms/BottomNavigationBar.jsx';
import { ResponsiveSidebarNav } from '../organisms/ResponsiveSidebarNav.jsx';

export const CarrierMobileTemplate = ({
                                          tabs,
                                          activeTab,
                                          onSelectTab,
                                          onSwitchRole,
                                          children,
                                          immersive = false,
                                      }) => {
    const { width } = useWindowDimensions();
    const format = getViewportFormat(width);
    const isMobile = format === '9:16';
    const setSimulatorOpen = useKayraStore((s) => s.setSimulatorDrawerOpen);
    const carrierId = useKayraStore((s) => s.snapshot?.carrier?.unique_id ?? '');
    const isTodayFullBleed = isMobile && activeTab === 'today';

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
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
                    {immersive || isTodayFullBleed ? (
                        <View style={styles.immersiveContent}>{children}</View>
                    ) : (
                        <ScrollView
                            style={styles.scroll}
                            contentContainerStyle={styles.scrollContent}
                            showsVerticalScrollIndicator={false}
                        >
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

                    {isMobile && !immersive ? (
                        <BottomNavigationBar tabs={tabs} activeKey={activeTab} onSelect={onSelectTab} />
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
        backgroundColor: colors.canvasBg,
    },
    immersiveContent: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        padding: spacing.lg,
        gap: spacing.lg,
        paddingBottom: spacing.xxl,
    },
    gridContainer: {
        flex: 1,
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