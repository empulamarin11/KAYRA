import { Platform } from 'react-native';

const MEMORY_QUEUE = [];
const SNAPSHOT_MEMORY = new Map();
let sequenceId = 1;

/**
 * Almacenamiento local tolerante a fallos. SQLite se usa cuando está disponible;
 * cualquier error de Expo Go/desacople nativo degrada a memoria sin bloquear UI.
 */
class ExpoSqliteOfflineStorage {
  db = null;
  initialized = false;
  initializing = null;

  async init() {
    if (this.initialized || Platform.OS === 'web') {
      this.initialized = true;
      return;
    }
    if (this.initializing) return this.initializing;

    this.initializing = (async () => {
      let timerId;
      const openDatabase = (async () => {
        let openedDatabase = null;
        try {
          const SQLite = await import('expo-sqlite');
          openedDatabase = await SQLite.openDatabaseAsync('kayra_offline.db');
          await openedDatabase.execAsync(`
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
          return openedDatabase;
        } catch {
          try {
            await openedDatabase?.closeAsync?.();
          } catch {
            // Una conexión parcialmente abierta no debe impedir el arranque.
          }
          return null;
        }
      })();
      const initializationTimeout = new Promise((resolve) => {
        timerId = setTimeout(() => resolve(null), 2000);
      });

      try {
        const database = await Promise.race([openDatabase, initializationTimeout]);
        this.db = database;
        if (!database) {
          // If the native open completes after the timeout, close it and keep memory mode.
          void openDatabase.then((lateDatabase) => lateDatabase?.closeAsync?.()).catch(() => undefined);
        }
      } catch {
        this.db = null;
      } finally {
        clearTimeout(timerId);
        this.initialized = true;
        this.initializing = null;
      }
    })();

    return this.initializing;
  }

  async executeDatabase(operation) {
    if (!this.db) return { succeeded: false, value: undefined };
    try {
      return { succeeded: true, value: await operation(this.db) };
    } catch {
      this.db = null;
      this.initialized = true;
      return { succeeded: false, value: undefined };
    }
  }

  writeQueueToWebStorage() {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('kayra_offline_queue', JSON.stringify(MEMORY_QUEUE));
      }
    } catch {
      // La cola en memoria sigue disponible aunque localStorage esté bloqueado o lleno.
    }
  }

  async enqueueAction(action) {
    await this.init();
    const createdAt = new Date().toISOString();
    const result = await this.executeDatabase((db) => db.runAsync(
      'INSERT INTO offline_queue (endpoint, method, body, created_at) VALUES (?, ?, ?, ?)',
      [action.endpoint, action.method, action.body, createdAt],
    ));
    if (result.succeeded) return;

    MEMORY_QUEUE.push({ id: sequenceId++, ...action, createdAt });
    this.writeQueueToWebStorage();
  }

  async listQueuedActions() {
    await this.init();
    const result = await this.executeDatabase((db) => db.getAllAsync(
      'SELECT id, endpoint, method, body, created_at as createdAt FROM offline_queue ORDER BY id ASC',
    ));
    if (result.succeeded) return result.value;

    if (MEMORY_QUEUE.length === 0) {
      try {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
          const raw = window.localStorage.getItem('kayra_offline_queue');
          if (raw) MEMORY_QUEUE.push(...JSON.parse(raw));
        }
      } catch {
        // Ignore invalid or unavailable local cache and continue with an empty queue.
      }
    }
    return [...MEMORY_QUEUE];
  }

  async removeAction(id) {
    await this.init();
    const result = await this.executeDatabase((db) => db.runAsync('DELETE FROM offline_queue WHERE id = ?', [id]));
    const memoryIndex = MEMORY_QUEUE.findIndex((item) => item.id === id);
    if (memoryIndex >= 0) MEMORY_QUEUE.splice(memoryIndex, 1);
    if (!result.succeeded) this.writeQueueToWebStorage();
  }

  async saveSnapshotCache(uniqueId, snapshot) {
    await this.init();
    SNAPSHOT_MEMORY.set(uniqueId, snapshot);
    const result = await this.executeDatabase((db) => db.runAsync(
      'INSERT OR REPLACE INTO snapshot_cache (unique_id, payload, updated_at) VALUES (?, ?, ?)',
      [uniqueId, JSON.stringify(snapshot), new Date().toISOString()],
    ));
    if (result.succeeded) return;

    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(`kayra_snap_${uniqueId}`, JSON.stringify(snapshot));
      }
    } catch {
      // El snapshot permanece disponible en SNAPSHOT_MEMORY durante esta sesión.
    }
  }

  async loadSnapshotCache(uniqueId) {
    await this.init();
    const result = await this.executeDatabase((db) => db.getFirstAsync(
      'SELECT payload FROM snapshot_cache WHERE unique_id = ?',
      [uniqueId],
    ));
    if (result.succeeded && result.value?.payload) {
      try {
        const snapshot = JSON.parse(result.value.payload);
        SNAPSHOT_MEMORY.set(uniqueId, snapshot);
        return snapshot;
      } catch {
        // Si el contenido SQLite está corrupto se intenta recuperar desde memoria/web.
      }
    }

    const inMemorySnapshot = SNAPSHOT_MEMORY.get(uniqueId);
    if (inMemorySnapshot) return inMemorySnapshot;

    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(`kayra_snap_${uniqueId}`);
        if (raw) {
          const snapshot = JSON.parse(raw);
          SNAPSHOT_MEMORY.set(uniqueId, snapshot);
          return snapshot;
        }
      }
    } catch {
      // Una caché ausente o inválida equivale a no tener snapshot offline.
    }
    return null;
  }
}

export const offlineStorage = new ExpoSqliteOfflineStorage();
