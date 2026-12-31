/**
 * Objetos de valor del contexto safety / Rikuy en la app.
 * Son inmutables y se validan al crearse. No conocen REST, el ESP32 ni React.
 */

/** Fuente de la coordenada: nunca se presenta un respaldo como GPS en vivo. */
export const ORIGEN_UBICACION = Object.freeze({
  MODULO_GPS: 'modulo_gps',
  TELEFONO: 'telefono',
  RESPALDO_CONFIGURADO: 'respaldo_configurado',
  DESCONOCIDO: 'desconocido',
});

export const NIVEL_RIESGO = Object.freeze({
  SEGURA: 'segura',
  PRECAUCION: 'precaucion',
  PELIGROSA: 'peligrosa',
});

/** Alertas de la cápsula que la app atiende en vivo. */
export const TIPO_ALERTA = Object.freeze({
  CAIDA: 'caida',
  PANICO: 'panico',
  GEOCERCA: 'geocerca',
  SIN_SENAL: 'sin_senal',
  SENAL_RESTAURADA: 'senal_restaurada',
  CAIDA_CANCELADA: 'caida_cancelada',
});

export const ESTADO_CONTINUIDAD = Object.freeze({
  SIN_LATIDOS: 'sin_latidos',
  EN_LINEA: 'en_linea',
  EXPIRADO: 'expirado',
});

const valorDe = (catalogo, valor, porDefecto) => (Object.values(catalogo).includes(valor) ? valor : porDefecto);

export const crearCoordenadaGPS = ({ latitud, longitud, etiqueta = '', origen = ORIGEN_UBICACION.DESCONOCIDO }) => {
  if (!Number.isFinite(latitud) || latitud < -90 || latitud > 90 || !Number.isFinite(longitud) || longitud < -180 || longitud > 180) throw new Error('CoordenadaGPS fuera de rango.');
  const origenValido = valorDe(ORIGEN_UBICACION, origen, ORIGEN_UBICACION.DESCONOCIDO);
  return Object.freeze({
    latitud,
    longitud,
    etiqueta: String(etiqueta),
    origen: origenValido,
    esRespaldo: origenValido === ORIGEN_UBICACION.RESPALDO_CONFIGURADO || origenValido === ORIGEN_UBICACION.DESCONOCIDO,
  });
};

/** Distancia de gran círculo entre dos coordenadas, en metros (Haversine). */
export const distanciaHaversineMetros = (a, b) => {
  const radioTierraMetros = 6371000;
  const aRad = (grados) => (grados * Math.PI) / 180;
  const diferenciaLatitud = aRad(b.latitud - a.latitud);
  const diferenciaLongitud = aRad(b.longitud - a.longitud);
  const h = Math.sin(diferenciaLatitud / 2) ** 2
    + Math.cos(aRad(a.latitud)) * Math.cos(aRad(b.latitud)) * Math.sin(diferenciaLongitud / 2) ** 2;
  return 2 * radioTierraMetros * Math.asin(Math.min(1, Math.sqrt(h)));
};

export const crearNivelRiesgo = (valor) => valorDe(NIVEL_RIESGO, valor, NIVEL_RIESGO.PRECAUCION);

/** Estado del WatchdogContinuidad tal como lo informa la cápsula. */
export const crearEstadoContinuidad = ({ estado, ultimoLatidoEn = null, ultimaCoordenadaConocida = null, umbralSegundos = 60 }) => Object.freeze({
  estado: valorDe(ESTADO_CONTINUIDAD, estado, ESTADO_CONTINUIDAD.SIN_LATIDOS),
  ultimoLatidoEn,
  ultimaCoordenadaConocida: ultimaCoordenadaConocida ? crearCoordenadaGPS(ultimaCoordenadaConocida) : null,
  umbralSegundos,
  sinSenal: estado === ESTADO_CONTINUIDAD.EXPIRADO,
});

export const crearTelemetriaBiometrica = ({ frecuenciaCardiaca, spo2, bateria, coordenadaGPS, registradaEn = new Date().toISOString() }) => {
  if (!Number.isFinite(frecuenciaCardiaca) || frecuenciaCardiaca <= 0 || !Number.isFinite(spo2) || spo2 < 0 || spo2 > 100 || !Number.isFinite(bateria) || bateria < 0 || bateria > 100) throw new Error('TelemetriaBiometrica contiene valores inválidos.');
  if (!coordenadaGPS || !Number.isFinite(coordenadaGPS.latitud) || !Number.isFinite(coordenadaGPS.longitud)) throw new Error('TelemetriaBiometrica requiere CoordenadaGPS válida.');
  return Object.freeze({ frecuenciaCardiaca, spo2, bateria, coordenadaGPS: Object.freeze({ ...coordenadaGPS }), registradaEn });
};
