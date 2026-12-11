import { offlineStorage } from './offlineQueue';

/** Persiste preferencias y comandos del asistente en el almacenamiento multiplataforma existente. */
export class PreferenciasAccesibilidadStorageRepository {
  constructor({ clave = 'KAYRA-ACCESIBILIDAD' } = {}) { this.clave = clave; }
  async obtener() { return offlineStorage.loadSnapshotCache(this.clave); }
  async guardar(preferencias) { return offlineStorage.saveSnapshotCache(this.clave, preferencias); }
}
