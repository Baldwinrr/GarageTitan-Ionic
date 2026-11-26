import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { App } from '@capacitor/app';
import { upcoming } from './due-alerts';
import { isAndroid, platform } from './platform';
import { WorkspaceStore } from './store';

@Injectable({ providedIn: 'root' })
export class Reminders {
  private readonly store = inject(WorkspaceStore);
  private applied = '';
  private pending = '';
  private readonly resume = signal(0);
  private readonly content = computed(() => {
    const data = this.store.data();
    return { vehicles: data.vehicles, services: data.services, plans: data.plans, documents: data.documents, enabled: data.reminders };
  }, { equal: (a, b) => Object.keys(a).every(key => a[key as keyof typeof a] === b[key as keyof typeof b]) });
  private generation = 0;
  readonly error = signal('');
  readonly android = isAndroid;

  constructor() {
    if (!isAndroid) return;
    void App.addListener('resume', () => {
      if (this.error()) this.resume.update(value => value + 1);
    }).catch(() => {});
    effect(() => {
      this.resume();
      if (this.store.unavailable()) return;
      const data = this.content();
      const alerts = data.enabled ? upcoming(data).map(row => ({
        label: `${row.vehicle} · ${row.label}`, date: row.date ?? '', soonByKm: row.remaining <= 500,
      })) : [];
      const request = { enabled: data.enabled, alerts };
      const hash = JSON.stringify(request);
      if (hash === this.applied || hash === this.pending) return;
      this.pending = hash;
      this.applied = '';
      const generation = ++this.generation;
      void platform.setReminders(request).then(({ visible }) => {
        if (generation !== this.generation) return;
        if (visible || !request.enabled) this.applied = hash;
        this.error.set(request.enabled && !visible ? 'Android bloquea los avisos. Revisa el permiso y el canal en sus ajustes.' : '');
      }).catch(error => {
        if (generation === this.generation) this.error.set((error as Error).message || 'Android no permitió programar los avisos.');
      }).finally(() => {
        if (generation === this.generation) this.pending = '';
      });
    });
  }

  async set(enabled: boolean) {
    if (enabled && !(await platform.enableReminders()).granted) throw new Error('Autoriza las notificaciones en los ajustes de Android.');
    await this.store.update(data => ({ ...data, reminders: enabled }));
  }
}
