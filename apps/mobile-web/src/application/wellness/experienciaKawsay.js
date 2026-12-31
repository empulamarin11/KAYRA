import { CuponBienestarCanjeado } from '../../domain/shared/domainEvents.js';
import { ESTADO_CUPON, estadoCupon } from '../../domain/wellness/experienciaKawsay.js';

export class ConsultarExperienciaKawsay {
    constructor({ repositorio }) { this.repositorio = repositorio; }
    ejecutar(portadoraId) { return this.repositorio.consultar(portadoraId); }
}

/** Prueba de canje: marca el cupón como usado. Ningún comercio aplica un descuento real. */
export class ProbarCanjeCupon {
    constructor({ repositorio }) { this.repositorio = repositorio; }
    async ejecutar({ portadoraId, cuponId, progreso }) {
        if (estadoCupon(progreso, false) === ESTADO_CUPON.BLOQUEADO) throw new Error('Abre tu cofre semanal para usar este cupón.');
        const usadoEn = await this.repositorio.usarCupon(portadoraId, cuponId);
        return Object.freeze({ usadoEn, evento: CuponBienestarCanjeado({ portadoraId, identificadorCupon: cuponId }) });
    }
}
