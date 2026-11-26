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

  save(next: WorkshopRecords): Promise<void> {
    const serviceIds = new Set(next.services.map(row => row.id));
    const photoIds = new Set(next.photos.map(row => row.id));
    return this.workspace.update(current => ({
      ...current, ...next,
      attachments: current.attachments.filter(row => row.owner !== 'service' || serviceIds.has(row.parentId)),
      vehicles: current.vehicles.map(row => {
        const km = next.services.filter(service => service.vehicleId === row.id)
          .reduce((maximum, service) => Math.max(maximum, service.km ?? 0), row.km);
        return { ...row, km, photoId: row.photoId && photoIds.has(row.photoId) ? row.photoId : undefined };
      }),
    }), this.workspace.version());
  }
}
