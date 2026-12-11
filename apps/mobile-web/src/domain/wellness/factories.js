import { CofreSemanal, CuponBienestar, PerfilBienestar, RutinaRespiracion } from './entities';
import { crearEstadoEmocional, crearInsigniaCalma, crearLineaBase7Dias } from './valueObjects';

export { crearEstadoEmocional, crearInsigniaCalma, crearLineaBase7Dias };
export const crearPerfilBienestar = (datos) => new PerfilBienestar(datos);
export const crearRutinaRespiracion = (datos) => new RutinaRespiracion(datos);
export const crearCofreSemanal = (datos) => new CofreSemanal(datos);
export const crearCuponBienestar = (datos) => new CuponBienestar(datos);
