import { effect, inject, Injectable, signal } from '@angular/core';
import { upcoming } from './due-alerts';
import { isAndroid, platform } from './platform';
import { WorkspaceStore } from './store';

@Injectable({ providedIn: 'root' })
export class Reminders {
  private readonly store = inject(WorkspaceStore);
  private last = '';
  private generation = 0;
  readonly error = signal('');
  readonly android = isAndroid;

  constructor() {
    if (!isAndroid) return;
    effect(() => {
      if (this.store.unavailable()) return;
      const data = this.store.data();
      const alerts = data.reminders ? upcoming(data).map(row => ({
        label: `${row.vehicle} · ${row.label}`, date: row.date ?? '', soonByKm: row.remaining <= 500,
      })) : [];
      const request = { enabled: data.reminders, alerts };
      const hash = JSON.stringify(request);
      if (hash === this.last) return;
      this.last = hash;
      const generation = ++this.generation;
      void platform.setReminders(request).then(() => {
        if (generation === this.generation) this.error.set('');
      }).catch(error => {
        if (generation === this.generation) this.error.set((error as Error).message || 'Android no permitió programar los avisos.');
      });
    });
  }

  async set(enabled: boolean) {
    if (enabled && !(await platform.enableReminders()).granted) throw new Error('Autoriza las notificaciones en los ajustes de Android.');
    await this.store.update(data => ({ ...data, reminders: enabled }));
  }
}
