import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Injectable, signal } from '@angular/core';

type Theme = 'light' | 'dark';
const key = 'garagetitan-ionic-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly dark = signal(false);
  private preference: Theme | null = null;
  private readonly system = matchMedia('(prefers-color-scheme: dark)');

  constructor() {
    try {
      const saved = localStorage.getItem(key);
      if (saved === 'light' || saved === 'dark') this.preference = saved;
    } catch { /* The app remains usable when storage is unavailable. */ }
    this.apply();
    this.system.addEventListener('change', () => this.apply());
  }

  toggle(): void {
    this.preference = this.dark() ? 'light' : 'dark';
    try { localStorage.setItem(key, this.preference); } catch { /* Session preference still applies. */ }
    this.apply();
  }

  private apply(): void {
    const dark = this.preference === null ? this.system.matches : this.preference === 'dark';
    this.dark.set(dark);
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    if (Capacitor.getPlatform() === 'android') {
      const style = dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
      void SystemBars.setStyle({ style }).catch(error => console.warn('No se pudo ajustar la barra del sistema', error));
    }
  }
}
