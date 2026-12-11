const comandosPermitidos = ['AYUDA', 'SOLICITAR_CUIDADO', 'COMPARTIR_UBICACION', 'INICIAR_RESPIRACION', 'LLAMAR_EMERGENCIAS'];
export const crearComandoAccesible = ({ intencion, parametros = {} }) => {
  const normalizada = String(intencion ?? '').trim().toUpperCase();
  if (!comandosPermitidos.includes(normalizada)) throw new Error('ComandoAccesible no reconocido.');
  return Object.freeze({ intencion: normalizada, parametros: Object.freeze({ ...parametros }) });
};
