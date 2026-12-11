export class AsistenteOkeyKayra {
  static interpretar(comandoAccesible, capacidades = {}) {
    const acciones = {
      AYUDA: 'mostrarAyuda',
      SOLICITAR_CUIDADO: 'crearSolicitudCuidado',
      COMPARTIR_UBICACION: 'compartirUbicacion',
      INICIAR_RESPIRACION: 'iniciarRutinaRespiracion',
      LLAMAR_EMERGENCIAS: 'activarLlamadaEmergencia',
    };
    const accion = acciones[comandoAccesible?.intencion];
    if (!accion || (capacidades[accion] === false)) return Object.freeze({ reconocido: false, accion: null });
    return Object.freeze({ reconocido: true, accion, parametros: comandoAccesible.parametros });
  }
}
