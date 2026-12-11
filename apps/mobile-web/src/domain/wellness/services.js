export class CalculadorCalma {
  static calcularPuntos({ checkIn = false, respiracionCompletada = false }) {
    return (checkIn ? 20 : 0) + (respiracionCompletada ? 40 : 0);
  }
  static completarRutina(perfilBienestar, rutinaRespiracion) {
    rutinaRespiracion.completar();
    const puntos = perfilBienestar.sumarPuntosCalma(40);
    return Object.freeze({ puntos, evento: 'RutinaCalmaCompletada', cofreSemanalDesbloqueado: perfilBienestar.cofre.desbloqueado });
  }
}
