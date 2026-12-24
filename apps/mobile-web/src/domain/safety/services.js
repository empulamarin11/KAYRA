import { distanciaHaversineMetros, NIVEL_RIESGO } from './valueObjects';

const PRIORIDAD = Object.freeze({ [NIVEL_RIESGO.PELIGROSA]: 3, [NIVEL_RIESGO.PRECAUCION]: 2, [NIVEL_RIESGO.SEGURA]: 1 });

/**
 * Servicio de dominio: elige la geocerca de mayor riesgo que contiene la coordenada.
 * Una coordenada de respaldo no prueba dónde está la Portadora, así que el resultado no es confiable.
 * @param {{latitud: number, longitud: number, esRespaldo?: boolean}} coordenada
 * @param {Array<import('./entities').Geocerca>} geocercas
 * @returns {Readonly<{nivel: string, geocerca: object|null, confiable: boolean}>}
 */
export const evaluarRiesgoEnGeocercas = (coordenada, geocercas = []) => {
  if (!coordenada) return Object.freeze({ nivel: NIVEL_RIESGO.PRECAUCION, geocerca: null, confiable: false });
  const coincidentes = geocercas.filter((geocerca) => geocerca.contiene(coordenada));
  const elegida = coincidentes.reduce((mayor, actual) => (!mayor || PRIORIDAD[actual.nivelRiesgo] > PRIORIDAD[mayor.nivelRiesgo] ? actual : mayor), null);
  return Object.freeze({
    nivel: elegida ? elegida.nivelRiesgo : NIVEL_RIESGO.PRECAUCION,
    geocerca: elegida,
    confiable: !coordenada.esRespaldo,
  });
};

/**
 * Versión con el DTO heredado del store (geofences en inglés). Se conserva para las
 * pantallas que aún no migraron a evaluarRiesgoEnGeocercas.
 */
export function evaluarRiesgoGeocerca(latitud, longitud, geocercas = []) {
  const punto = { latitud, longitud };
  const dentro = (geocerca) => distanciaHaversineMetros(punto, { latitud: geocerca.latitude, longitud: geocerca.longitude }) <= geocerca.radius_meters;
  const peligrosa = geocercas.find((geocerca) => geocerca.risk_level === 'dangerous' && dentro(geocerca));
  if (peligrosa) return { risk: 'dangerous', zoneName: peligrosa.name };
  const segura = geocercas.find((geocerca) => geocerca.risk_level === 'safe' && dentro(geocerca));
  if (segura) return { risk: 'safe', zoneName: segura.name };
  return { risk: 'caution', zoneName: 'Sector en tránsito' };
}

export class EvaluadorWatchdog {
  static evaluar(capsulaIoT, ahora) {
    const resultado = capsulaIoT.evaluarContinuidad(ahora);
    return Object.freeze({ ...resultado, evento: resultado.alerta ? 'AlertaWatchdogActivada' : null });
  }
}
