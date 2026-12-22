/**
 * @deprecated Usar VincularFamiliar (vincularFamiliar.js), que guarda vínculo y consentimiento
 * en una Unidad de Trabajo y publica los eventos después de confirmar.
 * Se mantiene solo por compatibilidad con código anterior.
 */

import { crearVinculoFamiliar } from '../../domain/identity/factories';

/**
 * Crea y guarda un VinculoFamiliar con un repositorio simple.
 * El agregado ya registra VinculoFamiliarCreado: aquí solo se extrae (antes se creaba dos veces).
 * @param {{repositorio: {guardar: Function}, datos: object}} parametros
 * @returns {Promise<Readonly<{vinculo: object, evento: object, eventos: ReadonlyArray<object>}>>}
 */
export const ejecutarCrearVinculoFamiliar = async ({ repositorio, datos }) => {
  if (!repositorio?.guardar) throw new TypeError('Se requiere un repositorio con guardar().');
  const vinculo = crearVinculoFamiliar(datos);
  await repositorio.guardar(vinculo);
  const eventos = vinculo.extraerEventos();
  return Object.freeze({ vinculo, evento: eventos[0], eventos });
};