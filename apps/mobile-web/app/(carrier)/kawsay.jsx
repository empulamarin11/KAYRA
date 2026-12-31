import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { CarrierKawsayScreen } from '../../src/presentation/screens/carrier/CarrierKawsayScreen.jsx';
import { LogrosKawsayScreen } from '../../src/presentation/screens/carrier/LogrosKawsayScreen.jsx';
/** vista: "logros" abre Mis logros y recompensas; "respirar" empieza la rutina de una vez. */
export default function CarrierKawsayRoute() {
    const { vista } = useLocalSearchParams();
    if (vista === 'logros') return <LogrosKawsayScreen />;
    return <CarrierKawsayScreen key={vista || 'inicio'} empezarRespirando={vista === 'respirar'} />;
}
