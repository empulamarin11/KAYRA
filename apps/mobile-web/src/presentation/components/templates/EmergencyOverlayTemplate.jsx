import React from 'react';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { ActiveCallPanel } from '../organisms/ActiveCallPanel.jsx';
import { EmergencyCountdownModal } from '../organisms/EmergencyCountdownModal.jsx';
import { IoTSimulatorDrawer } from '../organisms/IoTSimulatorDrawer.jsx';
import { useAlertasRikuy } from '../../hooks/useAlertasRikuy.js';
export const EmergencyOverlayTemplate = () => {
    // Alertas en vivo de la pulsera: caída → cuenta regresiva (Camila) o aviso (Mamá Elena).
    const { confirmarEstoyBien } = useAlertasRikuy();
    const fallVisible = useKayraStore((s) => s.fallModalVisible);
    const fallSeconds = useKayraStore((s) => s.fallCountdownSeconds);
    const setFallModal = useKayraStore((s) => s.setFallModal);
    const locationLabel = useKayraStore((s) => s.snapshot.telemetry.location_label);
    const activeCall = useKayraStore((s) => s.activeCallRequest);
    const acceptCareRequest = useKayraStore((s) => s.acceptCareRequest);
    const setActiveCall = useKayraStore((s) => s.setActiveCallRequest);
    const setBanner = useKayraStore((s) => s.setBanner);
    return (<>
      <EmergencyCountdownModal visible={fallVisible} initialSeconds={fallSeconds} locationLabel={locationLabel} onCancelSafe={() => {
            setFallModal(false);
            confirmarEstoyBien();
            setBanner({
                id: `safe-${Date.now()}`,
                tone: 'emerald',
                title: 'Alerta de caída cancelada',
                message: 'Confirmaste que te encuentras bien.',
            });
        }} onEscalateEcu911={() => {
            setFallModal(false);
            kayraUseCases.callEcu911();
        }}/>

      <ActiveCallPanel request={activeCall} onEndCall={() => {
            if (activeCall) {
                acceptCareRequest(activeCall, 'completed');
            }
            setActiveCall(null);
        }} onEscalateEcu911={() => {
            setActiveCall(null);
            kayraUseCases.callEcu911();
        }}/>

      <IoTSimulatorDrawer />
    </>);
};
