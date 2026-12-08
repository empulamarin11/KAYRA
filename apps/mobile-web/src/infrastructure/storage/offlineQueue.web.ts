import { OfflineStoragePort, QueuedAction } from '@/application/ports';
import { KayraSyncSnapshot } from '@/domain/models';

const MEMORY_QUEUE: QueuedAction[] = [];
const SNAPSHOT_MEMORY = new Map<string, KayraSyncSnapshot>();
let seqId = 1;

class WebOfflineStorage implements OfflineStoragePort {
  async init(): Promise<void> {
    return;
  }

  async enqueueAction(action: Omit<QueuedAction, 'id' | 'createdAt'>): Promise<void> {
    const createdAt = new Date().toISOString();
    MEMORY_QUEUE.push({ id: seqId++, ...action, createdAt });
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem('kayra_offline_queue', JSON.stringify(MEMORY_QUEUE));
      } catch {
        // ignore storage quota errors
      }
    }
  }

  async listQueuedActions(): Promise<QueuedAction[]> {
    if (
      MEMORY_QUEUE.length === 0 &&
      typeof window !== 'undefined' &&
      window.localStorage
    ) {
      try {
        const raw = window.localStorage.getItem('kayra_offline_queue');
        if (raw) {
          const parsed = JSON.parse(raw) as QueuedAction[];
          MEMORY_QUEUE.push(...parsed);
        }
      } catch {
        // ignore parse errors
      }
    }
    return [...MEMORY_QUEUE];
  }

  async removeAction(id: number): Promise<void> {
    const idx = MEMORY_QUEUE.findIndex((item) => item.id === id);
    if (idx >= 0) MEMORY_QUEUE.splice(idx, 1);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem('kayra_offline_queue', JSON.stringify(MEMORY_QUEUE));
      } catch {
        // ignore
      }
    }
  }

  async saveSnapshotCache(uniqueId: string, snapshot: KayraSyncSnapshot): Promise<void> {
    SNAPSHOT_MEMORY.set(uniqueId, snapshot);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(`kayra_snap_${uniqueId}`, JSON.stringify(snapshot));
      } catch {
        // ignore
      }
    }
  }

  async loadSnapshotCache(uniqueId: string): Promise<KayraSyncSnapshot | null> {
    const mem = SNAPSHOT_MEMORY.get(uniqueId);
    if (mem) return mem;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(`kayra_snap_${uniqueId}`);
        if (raw) return JSON.parse(raw) as KayraSyncSnapshot;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export const offlineStorage = new WebOfflineStorage();
