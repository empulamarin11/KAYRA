import { CapsulaIoT, CirculoCuidado, Geocerca, ModoSilencioso } from './entities';

export const crearCapsulaIoT = (datos) => new CapsulaIoT(datos);
export const crearGeocerca = (datos) => new Geocerca(datos);
export const crearCirculoCuidado = (datos) => new CirculoCuidado(datos);
export const crearModoSilencioso = (datos) => new ModoSilencioso(datos);
