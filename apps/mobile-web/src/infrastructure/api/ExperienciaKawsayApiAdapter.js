/**
 * Cliente API de Kawsay (Integrante 4) contra /wellness-experience.
 * Sin red, o si el servidor aún no publica la ruta, guarda el cupón usado en el teléfono.
 */
import { ExperienciaKawsayPort } from '../../application/ports/wellnessPorts.js';
import { offlineStorage } from '../storage/offlineQueue';
import { kayraApi } from './kayraApiClient.js';

const CLAVE = (portadoraId) => `kawsay-cupones:${portadoraId}`;
const codigoHttp = (error) => /^HTTP (\d{3})/.exec(String(error?.message ?? ''))?.[1] ?? null;

export class ExperienciaKawsayApiAdapter extends ExperienciaKawsayPort {
    constructor({ apiClient = kayraApi, almacenamiento = offlineStorage } = {}) {
        super();
        this.apiClient = apiClient;
        this.almacenamiento = almacenamiento;
    }

    async consultar(portadoraId) {
        const locales = await this.leerLocales(portadoraId);
        try {
            const datos = await this.apiClient.request(`/wellness-experience/${encodeURIComponent(portadoraId)}`);
            const usados = datos.cupones.filter((c) => c.usado).map((c) => [c.id, c.usado_en]);
            return {
                retosCompletados: datos.retos.filter((r) => r.completado).map((r) => r.id),
                cuponesUsados: { ...locales, ...Object.fromEntries(usados) },
            };
        }
        catch {
            return { retosCompletados: [], cuponesUsados: locales };
        }
    }

    async usarCupon(portadoraId, cuponId) {
        const ruta = `/wellness-experience/${encodeURIComponent(portadoraId)}/coupons/${encodeURIComponent(cuponId)}/redeem`;
        let usadoEn = new Date().toISOString();
        try {
            usadoEn = (await this.apiClient.request(ruta, { method: 'POST' })).usado_en;
        }
        catch (error) {
            const codigo = codigoHttp(error);
            if (codigo === '409') throw new Error('Tu cofre todavía no figura abierto en el servidor. Inténtalo de nuevo en un momento.');
            if (codigo && codigo !== '404') throw new Error('El servidor no pudo marcar el cupón. Inténtalo de nuevo.');
            // Sin red se envía después; con 404 no hay a dónde enviarlo.
            if (!codigo) await this.almacenamiento.enqueueAction({ endpoint: ruta, method: 'POST', body: '{}' });
        }
        await this.almacenamiento.saveSnapshotCache(CLAVE(portadoraId), { ...(await this.leerLocales(portadoraId)), [cuponId]: usadoEn });
        return usadoEn;
    }

    async leerLocales(portadoraId) {
        return (await this.almacenamiento.loadSnapshotCache(CLAVE(portadoraId))) || {};
    }
}
