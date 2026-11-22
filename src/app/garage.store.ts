import { Injectable, signal } from '@angular/core';
import { parseVehicles, type Vehicle } from './data/vehicles';

@Injectable({ providedIn: 'root' })
export class GarageStore {
  private readonly key = 'garagetitan-ionic-vehicles-v1';
  private readonly records = signal<readonly Vehicle[]>([]);
  readonly vehicles = this.records.asReadonly();
  readonly unavailable = signal(false);

  constructor() { this.reload(); }

  reload(): boolean {
    try {
      this.records.set(parseVehicles(localStorage.getItem(this.key)));
      this.unavailable.set(false);
      return true;
    } catch {
      this.unavailable.set(true);
      return false;
    }
  }

  save(next: readonly Vehicle[]): void {
    if (this.unavailable()) throw new Error('Los datos locales no se pudieron leer. Se conservaron sin cambios.');
    try { localStorage.setItem(this.key, JSON.stringify(next)); }
    catch { throw new Error('No se pudo guardar. Comprueba que el almacenamiento local esté disponible.'); }
    this.records.set(next);
  }
}
