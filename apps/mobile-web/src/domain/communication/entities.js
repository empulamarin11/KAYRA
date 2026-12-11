export class SolicitudCuidado {
  constructor({ identificador, portadoraId, cuidadoraId, motivo, estado = 'pendiente' }) {
    if (!identificador || !portadoraId || !cuidadoraId || !motivo) throw new Error('SolicitudCuidado requiere identificadores y motivo.');
    this.identificador = identificador;
    this.portadoraId = portadoraId;
    this.cuidadoraId = cuidadoraId;
    this.motivo = motivo;
    this.estado = estado;
    this.creadaEn = new Date().toISOString();
  }
  cambiarEstado(nuevoEstado) {
    if (!['pendiente', 'aceptada', 'en_llamada', 'completada'].includes(nuevoEstado)) throw new Error('Estado de SolicitudCuidado inválido.');
    this.estado = nuevoEstado;
  }
}
