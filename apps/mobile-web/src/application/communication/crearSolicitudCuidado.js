import { crearSolicitudCuidado } from '../../domain/communication/factories';

export const ejecutarCrearSolicitudCuidado = async ({ repositorio, datos }) => {
  const solicitud = crearSolicitudCuidado(datos);
  await repositorio.guardar(solicitud);
  return solicitud;
};
