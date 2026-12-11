export const colors = {
    // Paleta oficial KAYRA
    primaryTeal: '#0F766E',
    primaryTealLight: '#0F766E',
    vitalEmerald: '#10B981',
    warmAmber: '#F59E0B',
    empathyCoral: '#E11D48',
    // Fondos & Superficies
    canvasBg: '#F8FAFC',
    surface: '#FFFFFF',
    mintTint: '#F0FDFA',
    amberTint: '#FFFBEB',
    coralTint: '#FFF1F2',
    // Texto & Bordes
    nightSlate: '#0B2926',
    mutedText: '#64748B',
    borderLight: '#E2E8F0',
    white: '#FFFFFF',
};
export const temasVisuales = Object.freeze({
    'Calma Andina': Object.freeze({ principal: '#0F766E', acento: '#10B981', fondo: '#F8FAFC' }),
    'Atardecer Cálido': Object.freeze({ principal: '#E11D48', acento: '#F59E0B', fondo: '#F8FAFC' }),
    'Bosque Sereno': Object.freeze({ principal: '#0F766E', acento: '#10B981', fondo: '#F8FAFC' }),
    'Cielo Estelar': Object.freeze({ principal: '#0F766E', acento: '#F59E0B', fondo: '#F8FAFC' }),
});

export const typography = {
    fonts: {
        display: 'PlusJakartaSans_800ExtraBold',
        heading: 'PlusJakartaSans_700Bold',
        body: 'Inter_400Regular',
        bodyMedium: 'Inter_500Medium',
        bodySemiBold: 'Inter_600SemiBold',
        mono: 'JetBrainsMono_600SemiBold',
    },
    fallbackFonts: {
        display: 'Plus Jakarta Sans, system-ui, -apple-system, sans-serif',
        body: 'Inter, system-ui, -apple-system, sans-serif',
        mono: 'JetBrains Mono, monospace',
    },
    sizes: {
        display: 32,
        h1: 24,
        h2: 18,
        h3: 16,
        body: 14,
        caption: 12,
        micro: 11,
    },
};
export const radii = {
    input: 8,
    miniCard: 12,
    card: 16,
    feature: 24,
    pill: 9999,
};
export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
};
export const breakpoints = {
    mobileMax: 600, // < 600px -> 9:16 Móvil
    tabletMax: 1024, // 600px - 1024px -> 1:1 Tablet/Tótem
    desktopMin: 1025, // > 1024px -> 16:9 PC/Web
};
export function getViewportFormat(width) {
    if (width < breakpoints.mobileMax)
        return '9:16';
    if (width <= breakpoints.tabletMax)
        return '1:1';
    return '16:9';
}
