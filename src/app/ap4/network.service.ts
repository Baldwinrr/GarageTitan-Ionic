import { App } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { Network } from '@capacitor/network';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly status = signal<boolean | null>(null);
  readonly connected = this.status.asReadonly();
  private readonly visible = signal(document.visibilityState !== 'hidden');
  readonly active = this.visible.asReadonly();
  private sequence = 0;
  private disposed = false;
  private readonly listeners: PluginListenerHandle[] = [];

  constructor() {
    const visibility = () => this.setActive(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', visibility);
    inject(DestroyRef).onDestroy(() => {
      this.disposed = true;
      document.removeEventListener('visibilitychange', visibility);
      for (const listener of this.listeners) void listener.remove().catch(() => {});
    });
    void this.register(Network.addListener('networkStatusChange', ({ connected }) => {
      this.sequence += 1;
      this.status.set(connected);
    })).finally(() => this.refresh());
    if (Capacitor.isNativePlatform()) {
      void this.register(App.addListener('appStateChange', ({ isActive }) => this.setActive(isActive)));
    }
  }

  private async register(handle: Promise<PluginListenerHandle>) {
    try {
      const listener = await handle;
      if (this.disposed) await listener.remove();
      else this.listeners.push(listener);
    } catch { /* La consulta inicial y al regresar permanece disponible. */ }
  }

  private setActive(active: boolean) {
    if (active && !this.visible()) this.status.set(null);
    this.visible.set(active);
    if (active) void this.refresh();
  }

  private async refresh() {
    const sequence = ++this.sequence;
    const result = await Network.getStatus().catch(() => null);
    if (!this.disposed && sequence === this.sequence) this.status.set(result?.connected ?? null);
  }
}
