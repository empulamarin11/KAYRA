import { ConsultarExperienciaKawsay, ProbarCanjeCupon } from '../../application/wellness/experienciaKawsay.js';
import { ExperienciaKawsayApiAdapter } from '../api/ExperienciaKawsayApiAdapter.js';

/** Raíz de composición de Kawsay (Integrante 4). `repositorio` es opcional, para pruebas. */
export const crearComposicionKawsay = ({ repositorio = new ExperienciaKawsayApiAdapter() } = {}) => Object.freeze({
    consultarExperiencia: new ConsultarExperienciaKawsay({ repositorio }),
    probarCanje: new ProbarCanjeCupon({ repositorio }),
});

export const kawsayComposition = crearComposicionKawsay();
