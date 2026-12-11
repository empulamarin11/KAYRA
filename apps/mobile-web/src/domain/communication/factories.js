import { crearGestoAfectivo, crearTranscripcionAccesible } from './valueObjects';
import { SolicitudCuidado } from './entities';

export { crearGestoAfectivo, crearTranscripcionAccesible };
export const crearNotaVoz = ({ identificador, url, duracionSegundos }) => {
  if (!identificador || !url || !Number.isFinite(duracionSegundos) || duracionSegundos <= 0) throw new Error('NotaVoz requiere URL y duración positiva.');
  return Object.freeze({ identificador, url, duracionSegundos });
};
export const crearVideoCorto = ({ identificador, url, duracionSegundos }) => {
  if (!identificador || !url || !Number.isFinite(duracionSegundos) || duracionSegundos <= 0 || duracionSegundos > 60) throw new Error('VideoCorto debe durar entre 0 y 60 segundos.');
  return Object.freeze({ identificador, url, duracionSegundos });
};
export const crearSolicitudCuidado = (datos) => new SolicitudCuidado(datos);
