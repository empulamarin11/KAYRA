import React from 'react';
import { AsistenteOkeyKayraScreen } from '../../src/presentation/screens/shared/AsistenteOkeyKayraScreen.jsx';

/**
 * Ruta Expo Router para los marcos Cuidadora B1 (Inicio y Guía).
 * Pasa el rol Cuidadora a la pantalla; las interacciones y resultados llegan desde sus casos de uso.
 */
export default function CaregiverAssistantRoute() {
  return <AsistenteOkeyKayraScreen role="Cuidadora" />;
}
