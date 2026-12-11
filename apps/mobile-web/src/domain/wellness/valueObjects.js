const estadosPermitidos = ['Tranquila', 'Con energía', 'Cansada', 'Quiero hablar'];
export const crearEstadoEmocional = (valor) => {
  if (!estadosPermitidos.includes(valor)) throw new Error('EstadoEmocional no reconocido.');
  return Object.freeze({ valor });
};

export const crearLineaBase7Dias = ({ muestras, suenoPromedio, pulsoPromedio, similitud = 1 }) => {
  if (!Array.isArray(muestras) || muestras.length !== 7) throw new Error('LineaBase7Dias requiere exactamente siete muestras.');
  if (![suenoPromedio, pulsoPromedio, similitud].every(Number.isFinite) || similitud < 0 || similitud > 1) throw new Error('LineaBase7Dias contiene métricas inválidas.');
  return Object.freeze({ muestras: Object.freeze(muestras.map((muestra) => Object.freeze({ ...muestra }))), suenoPromedio, pulsoPromedio, similitud });
};

export const crearInsigniaCalma = ({ identificador, nombre, descripcion = '', desbloqueada = false }) => {
  if (!identificador || !nombre) throw new Error('InsigniaCalma requiere identificador y nombre.');
  return Object.freeze({ identificador, nombre, descripcion, desbloqueada: Boolean(desbloqueada) });
};
