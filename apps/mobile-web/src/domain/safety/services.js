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
