const gestosPermitidos = ['ABRAZO', 'BESO', 'TOQUE_CALMA'];
export const crearGestoAfectivo = (valor) => {
  if (!gestosPermitidos.includes(valor)) throw new Error('GestoAfectivo debe ser ABRAZO, BESO o TOQUE_CALMA.');
  return Object.freeze({ valor });
};

export const crearTranscripcionAccesible = ({ texto, idioma = 'es', descripcionAudio = '' }) => {
  if (!String(texto ?? '').trim()) throw new Error('TranscripcionAccesible no puede estar vacía.');
  return Object.freeze({ texto: texto.trim(), idioma, descripcionAudio });
};
