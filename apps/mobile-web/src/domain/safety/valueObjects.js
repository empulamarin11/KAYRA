export const crearCoordenadaGPS = ({ latitud, longitud, etiqueta = '' }) => {
  if (!Number.isFinite(latitud) || latitud < -90 || latitud > 90 || !Number.isFinite(longitud) || longitud < -180 || longitud > 180) throw new Error('CoordenadaGPS fuera de rango.');
  return Object.freeze({ latitud, longitud, etiqueta: String(etiqueta) });
};

export const crearTelemetriaBiometrica = ({ frecuenciaCardiaca, spo2, bateria, coordenadaGPS, registradaEn = new Date().toISOString() }) => {
  if (!Number.isFinite(frecuenciaCardiaca) || frecuenciaCardiaca <= 0 || !Number.isFinite(spo2) || spo2 < 0 || spo2 > 100 || !Number.isFinite(bateria) || bateria < 0 || bateria > 100) throw new Error('TelemetriaBiometrica contiene valores inválidos.');
  if (!coordenadaGPS || !Number.isFinite(coordenadaGPS.latitud) || !Number.isFinite(coordenadaGPS.longitud)) throw new Error('TelemetriaBiometrica requiere CoordenadaGPS válida.');
  return Object.freeze({ frecuenciaCardiaca, spo2, bateria, coordenadaGPS: Object.freeze({ ...coordenadaGPS }), registradaEn });
};
