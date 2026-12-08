import React from 'react';
import { useKayraStore } from '@/infrastructure/storage/useKayraStore';
import { StealthCalculatorOverlay } from '@/presentation/components/organisms';

export const StealthModeTemplate: React.FC = () => {
  const visible = useKayraStore((s) => s.stealthModeVisible);
  const setVisible = useKayraStore((s) => s.setStealthModeVisible);
  const sendCareRequest = useKayraStore((s) => s.sendCareRequest);

  return (
    <StealthCalculatorOverlay
      visible={visible}
      onExitStealth={() => setVisible(false)}
      onSilentSos={() => {
        sendCareRequest('need_to_talk');
      }}
    />
  );
};
