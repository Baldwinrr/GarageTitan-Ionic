import { Injectable, signal } from '@angular/core';
import { parseWorkshop } from '../ap3/records';
import { parseVehicles } from '../data/vehicles';
import { emptyWorkspace, type Workspace } from './model';
import { validateWorkspace } from './validation';
import { emptyQueue, type LabQueue, WorkspaceStorage, type WorkspaceSnapshot } from '../ap4/workspace-storage';
import { type LabReceipt, type LabRegistration, parseRegistration } from '../ap4/protocol';

type Registration = Pick<LabRegistration, 'kind' | 'id'>;

function checked(snapshot: WorkspaceSnapshot) {
  if (snapshot.schema !== undefined && snapshot.schema !== 2) throw new Error('Formato de garaje desconocido.');
  validateWorkspace(snapshot.data);
}

function enqueue(lab: LabQueue, data: Workspace, added?: Registration): LabQueue {
  if (!lab.enabled || !added) return lab;
  let entry: LabRegistration;
  if (added.kind === 'vehicle') {
    const vehicle = data.vehicles.find(item => item.id === added.id);
    if (!vehicle) return lab;
    entry = { kind: 'vehicle', id: vehicle.id, name: vehicle.name, km: vehicle.km };
  } else {
    const service = data.services.find(item => item.id === added.id);
    if (!service || !(lab.receivedVehicles.includes(service.vehicleId) ||
      lab.pending.some(item => item.kind === 'vehicle' && item.id === service.vehicleId))) return lab;
    entry = { kind: 'service', id: service.id, vehicleId: service.vehicleId, title: service.title, date: service.date };
  }
  return { ...lab, pending: [...lab.pending, parseRegistration(entry)] };
}

@Injectable({ providedIn: 'root' })
export class WorkspaceStore {
  private readonly value = signal(emptyWorkspace());
  readonly data = this.value.asReadonly();
  private readonly queue = signal(emptyQueue());
  readonly lab = this.queue.asReadonly();
  readonly unavailable = signal(false);
  private readonly storage = new WorkspaceStorage();
  private revision = -1;
  private generation = -1;

  async initialize(): Promise<void> {
    try {
      await this.storage.initialize(() => this.unavailable.set(true));
      const current = await this.storage.read();
      if (current) {
        checked(current);
        this.publish(current);
        if (!current.schema) await this.updateLab(lab => lab);
      } else {
        const vehicles = parseVehicles(localStorage.getItem('garagetitan-ionic-vehicles-v1'));
        const workshop = parseWorkshop(localStorage.getItem('garagetitan-ionic-workshop-v1'));
        const preference = localStorage.getItem('garagetitan-ionic-theme');
        const theme = preference === 'dark' || preference === 'light' ? preference : 'system';
        try {
          await this.update(() => ({ ...emptyWorkspace(), ...workshop, vehicles, theme }), -1);
        } catch (error) {
          // Otra ventana puede haber completado la migración antes de esta escritura.
          const migrated = await this.storage.read();
          if (!migrated) throw error;
          checked(migrated);
          this.publish(migrated);
        }
      }
    } catch {
      this.unavailable.set(true);
    }
  }

  private publish(snapshot: WorkspaceSnapshot) {
    const generation = snapshot.generation ?? snapshot.revision;
    if (snapshot.revision < this.revision || (snapshot.revision === this.revision && generation <= this.generation)) return;
    this.generation = generation;
    if (snapshot.revision !== this.revision) this.value.set(snapshot.data);
    this.revision = snapshot.revision;
    this.queue.set(snapshot.lab ?? emptyQueue());
  }

  async reload(): Promise<boolean> {
    try {
      const snapshot = await this.storage.read();
      if (!snapshot) throw new Error('No se encontró el registro local.');
      if (snapshot.revision !== this.revision || (snapshot.generation ?? snapshot.revision) !== this.generation || this.unavailable()) {
        checked(snapshot);
        this.publish(snapshot);
      }
      this.unavailable.set(false);
      return true;
    } catch {
      this.unavailable.set(true);
      return false;
    }
  }

  async update(change: (current: Workspace) => Workspace, expected?: number, added?: Registration): Promise<void> {
    if (this.unavailable()) throw new Error('No se puede guardar. Los datos originales se conservaron.');
    const snapshot = await this.storage.update(disk => {
      if (expected !== undefined && (disk?.revision ?? -1) !== expected)
        throw new Error('Los datos cambiaron mientras editabas. Actualiza y vuelve a intentarlo.');
      if (disk && disk.revision !== this.revision) checked(disk);
      const current = disk?.revision === this.revision ? this.value() : disk?.data;
      const data = change(current ?? emptyWorkspace());
      validateWorkspace(data, current);
      return { schema: 2, data, revision: (disk?.revision ?? -1) + 1,
        generation: (disk?.generation ?? disk?.revision ?? -1) + 1, lab: enqueue(disk?.lab ?? emptyQueue(), data, added) };
    });
    this.publish(snapshot);
  }

  enableLab(enabled: boolean): Promise<void> {
    return this.updateLab(lab => ({ ...lab, enabled }));
  }

  acknowledge(receipt: LabReceipt): Promise<void> {
    return this.updateLab(lab => {
      if (!lab.pending.some(row => row.kind === receipt.kind && row.id === receipt.id)) return lab;
      return {
        ...lab,
        pending: lab.pending.filter(row => row.id !== receipt.id || row.kind !== receipt.kind),
        receivedVehicles: receipt.kind === 'vehicle' ? [...lab.receivedVehicles, receipt.id] : lab.receivedVehicles,
        lastReceipt: receipt,
      };
    });
  }

  private async updateLab(change: (lab: LabQueue) => LabQueue): Promise<void> {
    if (this.unavailable()) throw new Error('No se pudo guardar el estado del laboratorio.');
    const snapshot = await this.storage.update(disk => {
      if (!disk) throw new Error('No se encontró el registro local.');
      if (disk.revision !== this.revision) checked(disk);
      return { ...disk, schema: 2, generation: (disk.generation ?? disk.revision) + 1, lab: change(disk.lab ?? emptyQueue()) };
    });
    this.publish(snapshot);
  }

  version(): number { return this.revision; }
}
