/** Puerto de salida de la experiencia Kawsay. ExperienciaKawsayApiAdapter lo implementa. */
const noImplementado = (metodo) => {
    throw new Error(`ExperienciaKawsayPort.${metodo} debe implementarse en infraestructura.`);
};

export class ExperienciaKawsayPort {
    /** @returns {Promise<{retosCompletados: string[], cuponesUsados: Record<string, string>}>} */
    async consultar() { noImplementado('consultar'); }

    /** Marca un cupón como usado. Devuelve la fecha ISO del primer uso. */
    async usarCupon() { noImplementado('usarCupon'); }
}
