import { computed, inject, Injectable } from '@angular/core';
import type { WorkshopRecords } from './records';
import { WorkspaceStore } from '../workspace/store';

@Injectable({ providedIn: 'root' })
export class WorkshopStore {
  private readonly workspace = inject(WorkspaceStore);
  readonly records = computed(() => {
    const { services, photos } = this.workspace.data();
    return { services, photos };
  });
  readonly unavailable = this.workspace.unavailable;

  reload(): Promise<boolean> { return this.workspace.reload(); }

  save(next: WorkshopRecords, expected = this.workspace.version(), addedId?: string): Promise<void> {
    const serviceIds = new Set(next.services.map(row => row.id));
    const photoIds = new Set(next.photos.map(row => row.id));
    const serviceKm = new Map<string, number>();
    for (const row of next.services) {
      if (row.km !== undefined) serviceKm.set(row.vehicleId, Math.max(row.km, serviceKm.get(row.vehicleId) ?? 0));
    }
    return this.workspace.update(current => ({
      ...current, ...next,
      attachments: current.attachments.filter(row => row.owner !== 'service' || serviceIds.has(row.parentId)),
      vehicles: current.vehicles.map(row => {
        const km = Math.max(row.km, serviceKm.get(row.id) ?? 0);
        return { ...row, km, photoId: row.photoId && photoIds.has(row.photoId) ? row.photoId : undefined };
      }),
    }), expected, addedId ? { kind: 'service', id: addedId } : undefined);
  }
}
