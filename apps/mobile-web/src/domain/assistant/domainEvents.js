/**
 * Eventos de dominio del asistente: forman parte del núcleo y no conocen REST ni UI.
 * Solo contienen rol e intención; nunca incluyen identificadores ni parámetros sensibles.
 */

/**
 * Congela recursivamente una carga para que un evento publicado no cambie después.
 * @param {unknown} valor - Dato interno que se copia antes de publicarse.
 * @returns {unknown} Copia inmutable adecuada para el sobre de dominio.
 */
const congelarProfundo = (valor) => {
  if (!valor || typeof valor !== 'object') return valor;
  if (Array.isArray(valor)) return Object.freeze(valor.map(congelarProfundo));
  return Object.freeze(Object.fromEntries(Object.entries(valor).map(([clave, elemento]) => [clave, congelarProfundo(elemento)])));
};

/**
 * Construye un evento inmutable con fecha ISO para auditoría local o integración.
 * @param {string} tipo - Nombre estable del evento de dominio.
 * @param {object} carga - Carga sanitizada que no contiene datos personales.
 * @returns {Readonly<object>} Sobre inmutable del evento.
 */
const crearEvento = (tipo, carga) => congelarProfundo({
  tipo,
  carga,
  ocurridoEn: new Date().toISOString(),
});

/**
 * Publica la interpretación aceptada sin transportar IDs ni valores de parámetros.
 * @param {{rol: string, intencion: string}} datos - Datos inocuos del resultado del agregado.
 * @returns {Readonly<object>} Evento ComandoAccesibleInterpretado inmutable.
 */
export const ComandoAccesibleInterpretado = ({ rol, intencion }) => crearEvento(
  'ComandoAccesibleInterpretado',
  { rol, intencion },
);

/**
 * Publica un rechazo de permiso o catálogo sin incluir identidad ni datos del comando.
 * @param {{rol: string, intencion: string, motivo: string}} datos - Motivo no sensible del rechazo.
 * @returns {Readonly<object>} Evento ComandoRechazado inmutable.
 */
export const ComandoRechazado = ({ rol, intencion, motivo }) => crearEvento(
  'ComandoRechazado',
  { rol, intencion, motivo },
);
