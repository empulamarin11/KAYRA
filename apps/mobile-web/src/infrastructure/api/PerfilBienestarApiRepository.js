import { kayraApi } from './kayraApiClient';
import { offlineStorage } from '../storage/offlineQueue';
import { PerfilBienestar, CofreSemanal } from '../../domain/wellness/entities';

export class PerfilBienestarApiRepository {
  async obtenerPorPortadora(portadoraId) {
    const snapshot = await kayraApi.getSnapshot(portadoraId);
    const progreso = snapshot.gamification;
    return new PerfilBienestar({
      portadoraId: snapshot.carrier.unique_id, puntosCalma: progreso.calm_points, racha: progreso.streak_days,
      metaSemanal: progreso.weekly_goal,
      cofre: Object.assign(new CofreSemanal({ identificador: 'cofre-semanal', metaPuntos: progreso.weekly_goal }), { desbloqueado: progreso.chest_unlocked, abierto: progreso.chest_opened }),
      cupones: [],
    });
  }
  async guardar(perfil) {
    const snapshot = await offlineStorage.loadSnapshotCache(perfil.portadoraId);
    if (!snapshot) return;
    const siguiente = { ...snapshot, gamification: { ...snapshot.gamification, calm_points: perfil.puntosCalma, streak_days: perfil.racha, chest_unlocked: perfil.cofre.desbloqueado, chest_opened: perfil.cofre.abierto } };
    await offlineStorage.saveSnapshotCache(perfil.portadoraId, siguiente);
  }

  async vincularPuntosActual() {
    return kayraApi.request('/gamification/me/link-points', {
      method: 'POST',
    });
  }
}
