const calcularDistanciaHaversine = (latitud1, longitud1, latitud2, longitud2) => {
  const radioTierraMetros = 6371000;
  const aRad = (grados) => (grados * Math.PI) / 180;
  const diferenciaLatitud = aRad(latitud2 - latitud1);
  const diferenciaLongitud = aRad(longitud2 - longitud1);
  const a = Math.sin(diferenciaLatitud / 2) ** 2
    + Math.cos(aRad(latitud1)) * Math.cos(aRad(latitud2)) * Math.sin(diferenciaLongitud / 2) ** 2;
  return 2 * radioTierraMetros * Math.asin(Math.min(1, Math.sqrt(a)));
};

/** Evalúa la posición de una Portadora contra sus Geocercas y conserva el DTO usado por la UI. */
export function evaluarRiesgoGeocerca(latitud, longitud, geocercas = []) {
  for (const geocerca of geocercas) {
    const distancia = calcularDistanciaHaversine(latitud, longitud, geocerca.latitude, geocerca.longitude);
    if (distancia <= geocerca.radius_meters && geocerca.risk_level === 'dangerous') {
      return { risk: 'dangerous', zoneName: geocerca.name };
    }
  }
  for (const geocerca of geocercas) {
    const distancia = calcularDistanciaHaversine(latitud, longitud, geocerca.latitude, geocerca.longitude);
    if (distancia <= geocerca.radius_meters && geocerca.risk_level === 'safe') {
      return { risk: 'safe', zoneName: geocerca.name };
    }
  }
  return { risk: 'caution', zoneName: 'Sector en tránsito' };
}

export class EvaluadorWatchdog {
  static evaluar(capsulaIoT, ahora) {
    const resultado = capsulaIoT.evaluarContinuidad(ahora);
    return Object.freeze({ ...resultado, evento: resultado.alerta ? 'AlertaWatchdogActivada' : null });
  }
}

/** ACL: traduce el protocolo del ESP32-C3/sensores a conceptos de dominio sin exponer hardware a la app. */
export const adaptarLecturaHardware = (lectura) => ({
  frecuenciaCardiaca: Number(lectura.heart_rate_bpm ?? lectura.pulso),
  spo2: Number(lectura.spo2_percent ?? lectura.saturacion),
  bateria: Number(lectura.battery_percent ?? lectura.bateria),
  coordenadaGPS: {
    latitud: Number(lectura.latitude ?? lectura.latitud),
    longitud: Number(lectura.longitude ?? lectura.longitud),
    etiqueta: lectura.location_label ?? lectura.etiqueta ?? '',
  },
});
