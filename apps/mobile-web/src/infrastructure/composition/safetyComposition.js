/**
 * Raíz de composición de safety / Rikuy: construye el cliente API y lo inyecta en los casos de uso.
 * La presentación recibe capacidades listas sin conocer REST ni la ACL. Mismo estilo que identityComposition.js.
 */

import { CompartirUbicacionTelefono } from '../../application/safety/compartirUbicacionTelefono';
import { ConfirmarEstoyBien } from '../../application/safety/confirmarEstoyBien';
import { ResolverPortadora } from '../../application/safety/resolverPortadora';
import { ConsultarRutaSegura } from '../../application/safety/consultarRutaSegura';
import { SimularEventoCapsula } from '../../application/safety/simularEventoCapsula';
import { VigilarAlertasRikuy } from '../../application/safety/vigilarAlertasRikuy';
import { RikuyAlertasWebSocket } from '../api/RikuyAlertasWebSocket';
import { RikuyApiAdapter } from '../api/RikuyApiAdapter';
import { ExpoUbicacionAdapter } from '../device/ExpoUbicacionAdapter';
import { useKayraStore } from '../storage/useKayraStore.js';

/**
 * @param {{apiClient?: object, obtenerSnapshotRespaldo?: () => object|null}} dependencias - Adaptadores opcionales para pruebas.
 * @returns {Readonly<object>} Casos de uso listos para la presentación.
 */
export const crearComposicionSafety = (dependencias = {}) => {
  const repositorioRikuy = new RikuyApiAdapter({
    obtenerSnapshotRespaldo: () => useKayraStore.getState().snapshot,
    ...dependencias,
  });
  const alertas = dependencias.alertas ?? new RikuyAlertasWebSocket();
  const ubicacion = dependencias.ubicacion ?? new ExpoUbicacionAdapter();
  return Object.freeze({
    consultarRutaSegura: new ConsultarRutaSegura({ repositorioRikuy, lecturasEnVivo: alertas }),
    simularEventoCapsula: new SimularEventoCapsula({ repositorioRikuy }),
    confirmarEstoyBien: new ConfirmarEstoyBien({ repositorioRikuy }),
    resolverPortadora: new ResolverPortadora({ repositorioRikuy }),
    compartirUbicacionTelefono: new CompartirUbicacionTelefono({ ubicacion, repositorioRikuy }),
    vigilarAlertasRikuy: new VigilarAlertasRikuy({ alertas }),
  });
};

/** Composición predeterminada con los adaptadores reales del proyecto. */
export const safetyComposition = crearComposicionSafety();
