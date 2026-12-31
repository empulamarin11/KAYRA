import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { CarrierKawsayScreen } from '../../src/presentation/screens/carrier/CarrierKawsayScreen.jsx';
import { LogrosKawsayScreen } from '../../src/presentation/screens/carrier/LogrosKawsayScreen.jsx';
/**
 * vista: "logros" abre Mis logros y recompensas; "respirar" empieza la rutina de una vez.
 * focus: "chest" lo envía Okey KAYRA para abrir el cofre, que está en Mis logros.
 */
export default function CarrierKawsayRoute() {
    const { vista, focus } = useLocalSearchParams();
    if (vista === 'logros' || (!vista && focus === 'chest')) return <LogrosKawsayScreen />;
    return <CarrierKawsayScreen key={vista || 'inicio'} empezarRespirando={vista === 'respirar'} />;
}
