import { Linking, Platform } from 'react-native';
import { KAYRA_DOMAIN_CONSTANTS } from '@/domain/rules';
import { useKayraStore } from '@/infrastructure/storage/useKayraStore';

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
      const canOpen = await Linking.canOpenURL(`tel:${KAYRA_DOMAIN_CONSTANTS.ECU_911_NUMBER}`).catch(() => false);
      if (canOpen) {
        await Linking.openURL(`tel:${KAYRA_DOMAIN_CONSTANTS.ECU_911_NUMBER}`);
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
