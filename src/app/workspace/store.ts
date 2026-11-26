import { Injectable, signal } from '@angular/core';
import { parseWorkshop } from '../ap3/records';
import { parseVehicles } from '../data/vehicles';
import { emptyWorkspace, type Workspace } from './model';
import { validateWorkspace } from './validation';

type Snapshot = { revision: number; data: Workspace };

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function completed(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Se canceló la escritura local.'));
  });
}

@Injectable({ providedIn: 'root' })
export class WorkspaceStore {
  private readonly value = signal(emptyWorkspace());
  readonly data = this.value.asReadonly();
  readonly unavailable = signal(false);
  private db?: IDBDatabase;
  private revision = -1;

  async initialize(): Promise<void> {
    try {
      const open = indexedDB.open('garagetitan-ionic', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('workspace');
      this.db = await result(open);
      this.db.onversionchange = () => { this.db?.close(); this.db = undefined; this.unavailable.set(true); };
      const current = await this.read();
      if (current) {
        validateWorkspace(current.data);
        this.publish(current);
      } else {
        const vehicles = parseVehicles(localStorage.getItem('garagetitan-ionic-vehicles-v1'));
        const workshop = parseWorkshop(localStorage.getItem('garagetitan-ionic-workshop-v1'));
        const preference = localStorage.getItem('garagetitan-ionic-theme');
        const theme = preference === 'dark' || preference === 'light' ? preference : 'system';
        try {
          await this.update(() => ({ ...emptyWorkspace(), ...workshop, vehicles, theme }), -1);
        } catch (error) {
          // Otra ventana puede haber terminado la primera migración durante esta lectura.
          const migrated = await this.read();
          if (!migrated) throw error;
          validateWorkspace(migrated.data);
          this.publish(migrated);
        }
      }
    } catch {
      this.unavailable.set(true);
    }
  }

  private async read(): Promise<Snapshot | undefined> {
    if (!this.db) throw new Error('El almacenamiento local no está disponible.');
    return result(this.db.transaction('workspace').objectStore('workspace').get('current'));
  }

  private publish(value: Snapshot) {
    if (value.revision < this.revision) return;
    this.revision = value.revision;
    this.value.set(value.data);
  }

  async reload(): Promise<boolean> {
    try {
      const snapshot = await this.read();
      if (!snapshot) throw new Error('No se encontró el registro local.');
      if (snapshot.revision !== this.revision || this.unavailable()) {
        validateWorkspace(snapshot.data);
        this.publish(snapshot);
      }
      this.unavailable.set(false);
      return true;
    } catch {
      this.unavailable.set(true);
      return false;
    }
  }

  async update(change: (current: Workspace) => Workspace, expected?: number): Promise<void> {
    if (!this.db || this.unavailable()) throw new Error('No se puede guardar. Los datos originales se conservaron.');
    const tx = this.db.transaction('workspace', 'readwrite');
    const store = tx.objectStore('workspace');
    const finish = completed(tx);
    let snapshot: Snapshot;
    try {
      const disk: Snapshot | undefined = await result(store.get('current'));
      if (expected !== undefined && (disk?.revision ?? -1) !== expected)
        throw new Error('Los datos cambiaron mientras editabas. Actualiza y vuelve a intentarlo.');
      if (disk && disk.revision !== this.revision) validateWorkspace(disk.data);
      const current = disk?.revision === this.revision ? this.value() : disk?.data;
      const data = change(current ?? emptyWorkspace());
      validateWorkspace(data, current);
      snapshot = { data, revision: (disk?.revision ?? -1) + 1 };
      await result(store.put(snapshot, 'current'));
    } catch (error) {
      try { tx.abort(); } catch { /* El motor ya canceló la escritura. */ }
      await finish.catch(() => {});
      throw error;
    }
    await finish;
    this.publish(snapshot);
  }

  version(): number { return this.revision; }
}
