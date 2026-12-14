import React from 'react';
import { CaregiverLinkScreen } from '../../src/presentation/screens/caregiver/CaregiverLinkScreen.jsx';

/**
 * Ruta Expo Router de B3 Gestión de IDs y apoyo y del estado B3-B sincronizado.
 * La pantalla obtiene datos/tema mediante assistantComposition y conserva esta pestaña
 * activa al confirmar un RKY o volver al formulario B3.
 */
export default function CaregiverLinkRoute() {
    return <CaregiverLinkScreen />;
}
