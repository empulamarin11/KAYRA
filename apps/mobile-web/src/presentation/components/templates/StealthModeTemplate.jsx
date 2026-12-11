import React from 'react';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { StealthCalculatorOverlay } from '../organisms/StealthCalculatorOverlay.jsx';
export const StealthModeTemplate = () => {
    const visible = useKayraStore((s) => s.stealthModeVisible);
    const setVisible = useKayraStore((s) => s.setStealthModeVisible);
    const sendCareRequest = useKayraStore((s) => s.sendCareRequest);
    return (<StealthCalculatorOverlay visible={visible} onExitStealth={() => setVisible(false)} onSilentSos={() => {
            sendCareRequest('need_to_talk');
        }}/>);
};
