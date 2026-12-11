import { crearIdentificadorVinculo, crearTemaVisual } from './valueObjects';
import { ConsentimientoLOPDP, VinculoFamiliar } from './entities';

export const crearPortadora = ({ identificador, nombre, temaVisual = 'Calma Andina' }) => {
  if (!String(nombre ?? '').trim()) throw new Error('Portadora requiere nombre.');
  return Object.freeze({ identificador: crearIdentificadorVinculo(identificador), nombre: nombre.trim(), temaVisual: crearTemaVisual(temaVisual) });
};

export const crearCuidadora = ({ identificador, nombre, relacion }) => {
  if (!String(nombre ?? '').trim()) throw new Error('Cuidadora requiere nombre.');
  return Object.freeze({ identificador: crearIdentificadorVinculo(identificador), nombre: nombre.trim(), relacion: String(relacion ?? '') });
};

export const crearVinculoFamiliar = ({ identificador, portadora, cuidadora, consentimiento }) => new VinculoFamiliar({
  identificador: crearIdentificadorVinculo(identificador), portadora, cuidadora,
  consentimiento: consentimiento instanceof ConsentimientoLOPDP ? consentimiento : new ConsentimientoLOPDP(consentimiento),
});
