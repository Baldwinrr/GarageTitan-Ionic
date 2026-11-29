import { computed, inject, Injectable } from '@angular/core';
import type { Vehicle } from './data/vehicles';
import { WorkspaceStore } from './workspace/store';

@Injectable({ providedIn: 'root' })
export class GarageStore {
  private readonly workspace = inject(WorkspaceStore);
  readonly vehicles = computed(() => this.workspace.data().vehicles);
  readonly unavailable = this.workspace.unavailable;

  reload(): Promise<boolean> { return this.workspace.reload(); }

  save(vehicles: readonly Vehicle[], expected = this.workspace.version(), addedId?: string): Promise<void> {
    return this.workspace.update(current => ({
      ...current, vehicles: [...vehicles],
      primary: vehicles.some(row => row.id === current.primary && !row.archived) ? current.primary : '',
    }), expected, addedId ? { kind: 'vehicle', id: addedId } : undefined);
  }
}
