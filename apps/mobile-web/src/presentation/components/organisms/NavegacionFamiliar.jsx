import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../atoms/Typography.jsx';
import { TextoFigma } from '../molecules/AccesoUI.jsx';
import { MarcoFigma, useBordesFigma, useEscalaFigma } from '../atoms/MarcoFigma.jsx';

const ACTIVO = '#0F766E';
const INACTIVO = '#4F6B62';
// Borde superior (1), margen (4) y opción (54).
const ALTO_OPCIONES = 59;

/**
 * Menú inferior del teléfono, para la portadora y para su familiar (Figma).
 * fondo: color de la barra; Figma usa crema o gris claro según la pantalla.
 * @param {{tabs: {key: string, label: string, icon: (color: string) => React.ReactNode, badgeCount?: number}[], activeKey: string, onSelect: (key: string) => void, fondo?: string}} props
 */
export const NavegacionFamiliar = ({ tabs, activeKey, onSelect, fondo = '#FFFCF5' }) => {
    const { bottom } = useBordesFigma();
    const escala = useEscalaFigma();
    const margenInferior = Math.max(bottom - 7, 5);
    return (
        <View style={{ height: (ALTO_OPCIONES + margenInferior) * escala, backgroundColor: fondo }}>
            <MarcoFigma>
                <View style={[styles.barra, { backgroundColor: fondo, paddingBottom: margenInferior }]}>
                    {tabs.map((tab) => {
                        const activo = tab.key === activeKey;
                        const color = activo ? ACTIVO : INACTIVO;
                        const pendientes = tab.badgeCount || 0;
                        return (
                            <Pressable
                                key={tab.key}
                                onPress={() => onSelect(tab.key)}
                                accessibilityRole="tab"
                                accessibilityState={{ selected: activo }}
                                accessibilityLabel={pendientes ? `${tab.label}, ${pendientes} pendientes` : tab.label}
                                style={[styles.opcion, activo && styles.opcionActiva]}
                            >
                                {tab.icon(color)}
                                <TextoFigma talla={12} alto={16} fuerte color={color}>{tab.label}</TextoFigma>
                                {pendientes ? (
                                    <View style={styles.insignia}>
                                        <Typography variant="micro" color={colors.white}>{pendientes}</Typography>
                                    </View>
                                ) : null}
                            </Pressable>
                        );
                    })}
                </View>
            </MarcoFigma>
        </View>
    );
};

const styles = StyleSheet.create({
    barra: { flexDirection: 'row', gap: 1, paddingTop: 4, paddingHorizontal: 11.5, borderTopWidth: 1, borderTopColor: '#DCEAE6' },
    opcion: { flex: 1, height: 54, paddingTop: 2, alignItems: 'center', borderRadius: 18 },
    opcionActiva: { backgroundColor: '#E8F3EC' },
    insignia: { position: 'absolute', top: 4, left: '58%', minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.empathyCoral },
});
