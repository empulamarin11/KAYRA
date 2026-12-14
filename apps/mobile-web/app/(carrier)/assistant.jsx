import React from 'react';
import { AsistenteOkeyKayraScreen } from '../../src/presentation/screens/shared/AsistenteOkeyKayraScreen.jsx';

/**
 * Ruta Expo Router para el marco Portadora A1 (Inicio, Guía y Aviso enviado).
 * Entrega el rol a la pantalla y monta su ciclo de eventos mediante el hook de presentación.
 */
export default function CarrierAssistantRoute() {
  return <AsistenteOkeyKayraScreen role="Portadora" />;
}
