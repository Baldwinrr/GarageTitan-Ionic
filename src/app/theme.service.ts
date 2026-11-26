import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import type { ThemeMode } from './workspace/model';
import { WorkspaceStore } from './workspace/store';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly store = inject(WorkspaceStore);
  private readonly system = matchMedia('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.system.matches);
  private readonly fallback = signal<ThemeMode>('system');
  readonly preference = computed(() => this.store.unavailable() ? this.fallback() : this.store.data().theme);
  readonly dark = computed(() => this.preference() === 'system' ? this.systemDark() : this.preference() === 'dark');

  constructor() {
    this.system.addEventListener('change', event => this.systemDark.set(event.matches));
    effect(() => {
      const dark = this.dark();
      document.documentElement.classList.toggle('ion-palette-dark', dark);
      if (Capacitor.getPlatform() === 'android') {
        const style = dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
        void SystemBars.setStyle({ style }).catch(error => console.warn('No se pudo ajustar la barra del sistema', error));
      }
    });
  }

  async toggle(): Promise<void> {
    await this.set(this.dark() ? 'light' : 'dark').catch(() => {});
  }

  async set(theme: ThemeMode): Promise<void> {
    if (this.store.unavailable()) this.fallback.set(theme);
    else await this.store.update(current => ({ ...current, theme }));
  }
}
