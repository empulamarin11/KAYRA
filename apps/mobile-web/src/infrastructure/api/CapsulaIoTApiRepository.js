import { kayraApi } from './kayraApiClient';
import { adaptarLecturaHardware } from '../../domain/safety/services';

export class CapsulaIoTApiRepository {
  constructor({ obtenerCapsula }) { this.obtenerCapsula = obtenerCapsula; }
  async obtenerPorPortadora(portadoraId) { return this.obtenerCapsula(portadoraId); }
  async registrarTelemetria(capsula) {
    const lectura = capsula.ultimaTelemetria;
    const dto = adaptarLecturaHardware({
      heart_rate_bpm: lectura.frecuenciaCardiaca, spo2_percent: lectura.spo2, battery_percent: lectura.bateria,
      latitude: lectura.coordenadaGPS.latitud, longitude: lectura.coordenadaGPS.longitud,
      location_label: lectura.coordenadaGPS.etiqueta,
    });
    return kayraApi.ingestTelemetry({
      carrier_id: capsula.portadoraId, heart_rate_bpm: dto.frecuenciaCardiaca, spo2_percent: dto.spo2,
      battery_percent: dto.bateria, latitude: dto.coordenadaGPS.latitud, longitude: dto.coordenadaGPS.longitud,
      location_label: dto.coordenadaGPS.etiqueta, accel_magnitude_g: 1, fall_detected: false, panic_button_pressed: false,
    });
  }
}
