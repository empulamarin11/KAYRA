import { kayraApi } from './kayraApiClient';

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

export class CapsulaIoTApiRepository {
  constructor({ obtenerCapsula }) { this.obtenerCapsula = obtenerCapsula; }
  async obtenerPorPortadora(portadoraId) { return this.obtenerCapsula(portadoraId); }
  async registrarTelemetria(capsula) {
    const lectura = capsula.ultimaTelemetria;
    return kayraApi.ingestTelemetry({
      carrier_id: capsula.portadoraId,
      reading_id: `APP-${capsula.portadoraId}-${Date.now().toString(36)}`,
      heart_rate_bpm: lectura.frecuenciaCardiaca,
      spo2_percent: lectura.spo2,
      battery_percent: lectura.bateria,
      latitude: lectura.coordenadaGPS.latitud,
      longitude: lectura.coordenadaGPS.longitud,
      location_label: lectura.coordenadaGPS.etiqueta,
      location_source: 'telefono',
      // La app no tiene acelerómetro: no inventa aceleración ni caídas.
      fall_detected: false,
      panic_button_pressed: false,
    });
  }
}
