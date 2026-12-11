import { Linking, Platform } from 'react-native';
import { CONSTANTES_DOMINIO_KAYRA } from '../domain/rules.js';
import { useKayraStore } from '../infrastructure/storage/useKayraStore.js';
export const kayraUseCases = {
    callEcu911: async () => {
        const store = useKayraStore.getState();
        store.setBanner({
            id: `ecu-${Date.now()}`,
            tone: 'coral',
            title: '🚨 Conectando con ECU 911',
            message: `Ubicación compartida: ${store.snapshot.telemetry.location_label}`,
        });
        if (Platform.OS !== 'web') {
            const canOpen = await Linking.canOpenURL(`tel:${CONSTANTES_DOMINIO_KAYRA.ECU_911_NUMBER}`).catch(() => false);
            if (canOpen) {
                await Linking.openURL(`tel:${CONSTANTES_DOMINIO_KAYRA.ECU_911_NUMBER}`);
            }
        }
    },
    callLinea171Op6: async () => {
        const store = useKayraStore.getState();
        store.setBanner({
            id: `l171-${Date.now()}`,
            tone: 'teal',
            title: '💚 Línea 171 · Opción 6 (MSP Ecuador)',
            message: 'Derivación confidencial de apoyo psicológico y bienestar emocional.',
        });
        if (Platform.OS !== 'web') {
            const canOpen = await Linking.canOpenURL('tel:171').catch(() => false);
            if (canOpen) {
                await Linking.openURL('tel:171');
            }
        }
    },
};
