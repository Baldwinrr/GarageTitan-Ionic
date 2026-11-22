import { Injectable, signal } from '@angular/core';
import { parseWorkshop, type WorkshopRecords } from './records';

@Injectable({ providedIn: 'root' })
export class WorkshopStore {
  private readonly key = 'garagetitan-ionic-workshop-v1';
  private readonly data = signal<WorkshopRecords>({ services: [], photos: [] });
  readonly records = this.data.asReadonly();
  readonly unavailable = signal(false);

  constructor() { this.reload(); }

  reload(): boolean {
    try {
      this.data.set(parseWorkshop(localStorage.getItem(this.key)));
      this.unavailable.set(false);
      return true;
    } catch {
      this.unavailable.set(true);
      return false;
    }
  }

  save(next: WorkshopRecords): void {
    if (this.unavailable()) throw new Error('Los datos no se pueden leer. Se conservó el archivo original.');
    const value = JSON.stringify(next);
    const valid = parseWorkshop(value);
    try { localStorage.setItem(this.key, value); }
    catch { throw new Error('No se pudo guardar. Comprueba el espacio de almacenamiento.'); }
    this.data.set(valid);
  }
}
