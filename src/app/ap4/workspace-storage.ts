import { Storage } from '@ionic/storage';
import type { Workspace } from '../workspace/model';
import type { LabReceipt, LabRegistration } from './protocol';

export interface LabQueue {
  enabled: boolean;
  pending: LabRegistration[];
  receivedVehicles: string[];
  lastReceipt: LabReceipt | null;
}

export const emptyQueue = (): LabQueue => ({ enabled: false, pending: [], receivedVehicles: [], lastReceipt: null });

export interface WorkspaceSnapshot {
  schema?: 2;
  revision: number;
  generation?: number;
  data: Workspace;
  lab?: LabQueue;
}

type Update = (current: WorkspaceSnapshot | undefined) => WorkspaceSnapshot;
const storeName = 'workspace';
const currentKey = 'current';

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function committed(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Se canceló la escritura local.'));
  });
}

export class WorkspaceStorage {
  private readonly driverName = 'garageWorkspaceIndexedDB';
  private readonly storage = new Storage({ driverOrder: [this.driverName] });

  async initialize(invalidate: () => void): Promise<void> {
    let database: IDBDatabase;
    const read = () => result<WorkspaceSnapshot | undefined>(database.transaction(storeName).objectStore(storeName).get(currentKey));
    const rejectDelete = () => Promise.reject(new Error('La base del garaje requiere una restauración validada.'));
    await this.storage.defineDriver({
      _driver: this.driverName,
      _support: typeof indexedDB !== 'undefined',
      _initStorage: async () => {
        const open = indexedDB.open('garagetitan-ionic', 1);
        open.onupgradeneeded = () => open.result.createObjectStore(storeName);
        database = await result(open);
        database.onversionchange = () => { database.close(); invalidate(); };
      },
      getItem: async (key: string) => key === currentKey ? (await read()) ?? null : null,
      // Ionic Storage ejecuta el cambio en una sola transacción IndexedDB de lectura y escritura.
      setItem: async (key: string, update: Update) => {
        if (key !== currentKey) throw new Error('Clave de garaje inválida.');
        const tx = database.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const finish = committed(tx);
        let next: WorkspaceSnapshot;
        try {
          const before = await result<WorkspaceSnapshot | undefined>(store.get(key));
          next = update(before);
          await result(store.put(next, key));
        } catch (error) {
          try { tx.abort(); } catch { /* El motor ya canceló la escritura. */ }
          await finish.catch(() => {});
          throw error;
        }
        await finish;
        return next;
      },
      keys: async () => (await read()) ? [currentKey] : [],
      length: async () => (await read()) ? 1 : 0,
      key: async (index: number) => index === 0 && (await read()) ? currentKey : null,
      iterate: async (visit: (value: WorkspaceSnapshot, key: string, index: number) => unknown) => {
        const current = await read();
        return current && visit(current, currentKey, 1);
      },
      removeItem: rejectDelete,
      clear: rejectDelete,
    });
    await this.storage.create();
  }

  async read(): Promise<WorkspaceSnapshot | undefined> {
    return (await this.storage.get(currentKey) as WorkspaceSnapshot | null) ?? undefined;
  }

  update(change: Update): Promise<WorkspaceSnapshot> {
    return this.storage.set(currentKey, change) as Promise<WorkspaceSnapshot>;
  }
}
