import { Platform } from 'react-native';
const MEMORY_QUEUE = [];
const SNAPSHOT_MEMORY = new Map();
let seqId = 1;
class ExpoSqliteOfflineStorage {
    db = null;
    initialized = false;
    async init() {
        if (this.initialized)
            return;
        if (Platform.OS === 'web') {
            this.initialized = true;
            return;
        }
        try {
            const SQLite = await import('expo-sqlite');
            this.db = await SQLite.openDatabaseAsync('kayra_offline.db');
            await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS offline_queue (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          endpoint TEXT NOT NULL,
          method TEXT NOT NULL,
          body TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS snapshot_cache (
          unique_id TEXT PRIMARY KEY,
          payload TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
            this.initialized = true;
        }
        catch {
            this.db = null;
            this.initialized = true;
        }
    }
    async enqueueAction(action) {
        await this.init();
        const createdAt = new Date().toISOString();
        if (!this.db) {
            MEMORY_QUEUE.push({ id: seqId++, ...action, createdAt });
            if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
                try {
                    window.localStorage.setItem('kayra_offline_queue', JSON.stringify(MEMORY_QUEUE));
                }
                catch {
                    // ignore quota errors
                }
            }
            return;
        }
        await this.db.runAsync('INSERT INTO offline_queue (endpoint, method, body, created_at) VALUES (?, ?, ?, ?)', [action.endpoint, action.method, action.body, createdAt]);
    }
    async listQueuedActions() {
        await this.init();
        if (!this.db) {
            if (MEMORY_QUEUE.length === 0 &&
                Platform.OS === 'web' &&
                typeof window !== 'undefined' &&
                window.localStorage) {
                try {
                    const raw = window.localStorage.getItem('kayra_offline_queue');
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        MEMORY_QUEUE.push(...parsed);
                    }
                }
                catch {
                    // ignore
                }
            }
            return [...MEMORY_QUEUE];
        }
        const rows = await this.db.getAllAsync('SELECT id, endpoint, method, body, created_at as createdAt FROM offline_queue ORDER BY id ASC');
        return rows;
    }
    async removeAction(id) {
        await this.init();
        if (!this.db) {
            const idx = MEMORY_QUEUE.findIndex((item) => item.id === id);
            if (idx >= 0)
                MEMORY_QUEUE.splice(idx, 1);
            if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
                try {
                    window.localStorage.setItem('kayra_offline_queue', JSON.stringify(MEMORY_QUEUE));
                }
                catch {
                    // ignore
                }
            }
            return;
        }
        await this.db.runAsync('DELETE FROM offline_queue WHERE id = ?', [id]);
    }
    async saveSnapshotCache(uniqueId, snapshot) {
        await this.init();
        SNAPSHOT_MEMORY.set(uniqueId, snapshot);
        if (!this.db) {
            if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
                try {
                    window.localStorage.setItem(`kayra_snap_${uniqueId}`, JSON.stringify(snapshot));
                }
                catch {
                    // ignore
                }
            }
            return;
        }
        await this.db.runAsync('INSERT OR REPLACE INTO snapshot_cache (unique_id, payload, updated_at) VALUES (?, ?, ?)', [uniqueId, JSON.stringify(snapshot), new Date().toISOString()]);
    }
    async loadSnapshotCache(uniqueId) {
        await this.init();
        if (!this.db) {
            const mem = SNAPSHOT_MEMORY.get(uniqueId);
            if (mem)
                return mem;
            if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
                try {
                    const raw = window.localStorage.getItem(`kayra_snap_${uniqueId}`);
                    if (raw)
                        return JSON.parse(raw);
                }
                catch {
                    return null;
                }
            }
            return null;
        }
        const row = await this.db.getFirstAsync('SELECT payload FROM snapshot_cache WHERE unique_id = ?', [uniqueId]);
        if (!row?.payload)
            return null;
        return JSON.parse(row.payload);
    }
}
export const offlineStorage = new ExpoSqliteOfflineStorage();
