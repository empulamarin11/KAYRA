/**
 * Adaptador del GPS del celular (Integrante 2). Implementa UbicacionTelefonoPort con expo-location.
 * ACL: traduce el objeto de expo-location a {latitud, longitud, precisionMetros, registradaEn}.
 * En la web, expo-location usa el GPS del navegador (pide permiso al abrir).
 */
import * as Location from 'expo-location';
import { UbicacionTelefonoPort } from '../../application/ports/safetyPorts';

export class ExpoUbicacionAdapter extends UbicacionTelefonoPort {
  async pedirPermiso() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  }

  async seguir(alCambiar, alFallar = () => {}) {
    const suscripcion = await Location.watchPositionAsync(
      // Máxima precisión: avisa cada 3 s o cada 3 m que se mueva la persona.
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 3000, distanceInterval: 3 },
      (lectura) => {
        const { latitude, longitude, accuracy } = lectura.coords;
        alCambiar(Object.freeze({
          latitud: latitude,
          longitud: longitude,
          precisionMetros: Number.isFinite(accuracy) ? accuracy : null,
          registradaEn: new Date(lectura.timestamp || Date.now()).toISOString(),
        }));
      },
      (mensaje) => alFallar(new Error(String(mensaje))),
    );
    return () => suscripcion.remove();
  }
}
