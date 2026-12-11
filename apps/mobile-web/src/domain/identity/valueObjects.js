/** Identificadores compartidos por el contexto de identidad. */
export const crearIdentificadorVinculo = (valor) => {
  const normalizado = String(valor ?? '').trim().toUpperCase();
  if (!/^(RKY|FAM)-\d{4}$/.test(normalizado)) throw new Error('IdentificadorVinculo debe cumplir RKY-XXXX o FAM-XXXX.');
  return Object.freeze({ valor: normalizado, tipo: normalizado.startsWith('RKY-') ? 'Portadora' : 'Cuidadora' });
};

export const crearTemaVisual = (valor) => {
  const temas = ['Calma Andina', 'Atardecer Cálido', 'Bosque Sereno', 'Cielo Estelar'];
  if (!temas.includes(valor)) throw new Error('TemaVisual no reconocido.');
  return Object.freeze({ valor });
};
