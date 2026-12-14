/**
 * Fábricas de dominio del asistente: ensamblan Value Objects después de validar invariantes.
 * Estas funciones reciben únicamente el Lenguaje Ubicuo, nunca DTOs HTTP.
 */

import { ComandoAccesible, crearPasoGuiaAccesible, normalizarRolAsistente } from './valueObjects';

/**
 * Crea un comando español y valida que sus IDs pertenezcan al tipo de persona correcto.
 * @param {{rol: string, intencion: string, parametros?: object, portadoraId?: string|null, cuidadoraId?: string|null}} datos - Entrada de dominio.
 * @returns {ComandoAccesible} Comando inmutable listo para el agregado.
 */
export const crearComandoAccesible = (datos) => {
  const rol = normalizarRolAsistente(datos?.rol);
  const portadoraId = datos?.portadoraId ?? null;
  const cuidadoraId = datos?.cuidadoraId ?? null;
  if (portadoraId && !/^RKY-\d{4}$/i.test(portadoraId)) {
    throw new TypeError('portadoraId debe cumplir el formato RKY-XXXX.');
  }
  if (cuidadoraId && !/^FAM-\d{4}$/i.test(cuidadoraId)) {
    throw new TypeError('cuidadoraId debe cumplir el formato FAM-XXXX.');
  }
  if (rol === 'Portadora' && cuidadoraId && !portadoraId) {
    throw new TypeError('Una Cuidadora objetivo requiere también la identidad de la Portadora.');
  }
  return new ComandoAccesible({ ...datos, rol, portadoraId, cuidadoraId });
};

/**
 * Crea una guía accesible paso a paso según el rol del dominio.
 * @param {'Portadora'|'Cuidadora'} rolEntrada - Rol ya traducido por la ACL.
 * @returns {ReadonlyArray<Readonly<object>>} Pasos ordenados e inmutables.
 */
export const crearGuiaAccesible = (rolEntrada) => {
  const rol = normalizarRolAsistente(rolEntrada);
  const instrucciones = rol === 'Portadora'
    ? [
      ['Di lo que necesitas', 'Elige una intención accesible disponible para ti.'],
      ['Confirma la acción', 'Escucha o lee la respuesta antes de continuar.'],
      ['Pide apoyo', 'Usa Avisar círculo si necesitas contactar tu red de apoyo.'],
    ]
    : [
      ['Revisa las solicitudes', 'Consulta los avisos pendientes de la Portadora.'],
      ['Elige una acción permitida', 'Puedes revisar la ubicación o enviar un abrazo.'],
      ['Confirma el contacto', 'Solicita una llamada cuando haga falta conversar.'],
    ];
  return Object.freeze(instrucciones.map(([titulo, instruccion], indice) => crearPasoGuiaAccesible({
    numero: indice + 1,
    titulo,
    instruccion,
  })));
};
