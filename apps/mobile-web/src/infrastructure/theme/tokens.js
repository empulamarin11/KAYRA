export const colors = {
    // Paleta oficial KAYRA
    primaryTeal: '#0F766E',
    primaryTealLight: '#0F766E',
    vitalEmerald: '#10B981',
    warmAmber: '#F59E0B',
    empathyCoral: '#E11D48',
    // Fondos & Superficies
    canvasBg: '#FAF7F0',
    surface: '#FFFCF5',
    mintTint: '#F0FDFA',
    amberTint: '#FFFBEB',
    coralTint: '#FFF1F2',
    // Texto & Bordes
    nightSlate: '#163C36',
    mutedText: '#405C53',
    borderLight: '#E2E8F0',
    white: '#FFFFFF',
};

export const temasVisuales = Object.freeze({
    'Calma Andina': Object.freeze({ principal: '#0F766E', acento: '#10B981', fondo: '#FAF7F0' }),
    'Atardecer Cálido': Object.freeze({ principal: '#E11D48', acento: '#F59E0B', fondo: '#FAF7F0' }),
    'Bosque Sereno': Object.freeze({ principal: '#0F766E', acento: '#10B981', fondo: '#FAF7F0' }),
    'Cielo Estelar': Object.freeze({ principal: '#0F766E', acento: '#F59E0B', fondo: '#FAF7F0' }),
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
    mobileMax: 600,
    tabletMax: 1024,
    desktopMin: 1025,
};

export function getViewportFormat(width) {
    if (width < breakpoints.mobileMax) return '9:16';
    if (width <= breakpoints.tabletMax) return '1:1';
    return '16:9';
}