import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonCard, IonFab, IonFabButton, IonIcon, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonLabel, IonList, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { GarageStore } from '../garage.store';
import { checkDate, label } from '../ap3/records';
import { PullRefresh } from '../ap3/pull-refresh';
import { WorkshopStore } from '../ap3/workshop.store';

@Component({
  selector: 'gt-services',
  imports: [Frame, FormsModule, RouterLink, IonCard, IonFab, IonFabButton, IonIcon, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonLabel,
    IonList, IonRefresher, IonRefresherContent, PullRefresh],
  template: `
    <gt-frame returnPath="/garaje" returnLabel="Volver al garaje">
      <ion-refresher slot="fixed" gtPullRefresh (reload)="reload()">
        <ion-refresher-content pullingIcon="arrow-down-circle-outline" pullingText="Desliza para actualizar" refreshingText="Leyendo servicios…" />
      </ion-refresher>
      @if (garage.vehicles().length && !store.unavailable()) {
        <ion-fab slot="fixed" vertical="bottom" horizontal="end">
          <ion-fab-button aria-label="Nuevo servicio" (click)="vehicleId = selectedVehicle() ?? ''; form.showModal()"><ion-icon name="add-outline" aria-hidden="true" /></ion-fab-button>
        </ion-fab>
      }
      <header class="page-heading"><h1>Servicios</h1></header>
      <ion-card class="hero catalog-hero">
        <div class="hero-copy"><p class="hero-title">Historial de taller</p>
          <p class="hero-caption">{{ rows().length }} {{ rows().length === 1 ? 'servicio registrado' : 'servicios registrados' }}</p></div>
        <div class="hero-art" aria-hidden="true"><ion-icon name="construct-outline" /></div>
      </ion-card>
      @if (store.unavailable()) {
        <p class="panel notice" role="alert">No se pudo leer el archivo de servicios. Los datos originales se conservaron.</p>
      }
      @if (!garage.vehicles().length) {
        <p class="panel notice">Añade un vehículo para registrar su mantenimiento. <a routerLink="/garaje">Abrir Mi garaje</a></p>
      } @else if (selectedVehicle()) {
        <p class="ap3-feedback">Servicios de {{ vehicleName(selectedVehicle() ?? '') }} · <a routerLink="/servicios">Ver todos</a></p>
      }
      <h2>Servicios guardados</h2>
      @if (!rows().length) { <p class="panel notice">Todavía no hay servicios para mostrar.</p> }
      <ion-list class="ap3-list ap3-service-list" aria-label="Servicios guardados">
        @for (entry of rows(); track entry.id) {
          <ion-item-sliding class="panel ap3-service-record" #sliding>
            <ion-item lines="none">
              <span class="row-icon" slot="start"><ion-icon name="construct-outline" aria-hidden="true" /></span>
              <ion-label><h3>{{ entry.title }}</h3><p>{{ vehicleName(entry.vehicleId) }} · {{ entry.date }}</p>
                @if (removing() === entry.id) {
                  <button type="button" class="text-control" (click)="remove(entry.id)">Confirmar eliminación</button>
                  <button type="button" class="text-control" (click)="removing.set(null)">Conservar servicio</button>
                } @else {
                  <button type="button" class="text-control" (click)="removing.set(entry.id)" [attr.aria-label]="'Eliminar ' + entry.title">Eliminar</button>
                }
              </ion-label>
            </ion-item>
            <ion-item-options side="end">
              <ion-item-option color="danger" (click)="removing.set(entry.id); sliding.close()">
                <ion-icon name="trash-outline" slot="start" aria-hidden="true" /> Eliminar
              </ion-item-option>
            </ion-item-options>
          </ion-item-sliding>
        }
      </ion-list>
      <button type="button" class="text-control" (click)="reload()">Actualizar servicios</button>
      <p class="ap3-feedback" role="status">{{ status() }}</p>
      <dialog #form class="ap3-dialog" aria-label="Nuevo servicio" (close)="error.set('')">
        <form class="garage-form" (ngSubmit)="save(form)">
          <h2>Nuevo servicio</h2>
          <label>Vehículo <select name="vehicle" [(ngModel)]="vehicleId" required>
            <option value="">Selecciona un vehículo</option>
            @for (vehicle of garage.vehicles(); track vehicle.id) { <option [value]="vehicle.id">{{ vehicle.name }}</option> }
          </select></label>
          <label>Concepto <input name="title" [(ngModel)]="title" maxlength="80" required /></label>
          <label>Fecha <input type="date" name="date" [(ngModel)]="date" required /></label>
          @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
          <div class="form-actions"><button type="submit" class="primary-control">Guardar servicio</button>
            <button type="button" class="text-control" (click)="form.close()">Cerrar</button></div>
        </form>
      </dialog>
    </gt-frame>`,
})
export class Services {
  readonly store = inject(WorkshopStore);
  readonly garage = inject(GarageStore);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  readonly selectedVehicle = computed(() => this.params().get('vehiculo'));
  readonly rows = computed(() => this.store.records().services.filter(row => !this.selectedVehicle() || row.vehicleId === this.selectedVehicle()));
  readonly status = signal('');
  readonly error = signal('');
  readonly removing = signal<string | null>(null);
  vehicleId = '';
  title = '';
  date = '';

  vehicleName(id: string): string { return this.garage.vehicles().find(row => row.id === id)?.name ?? 'Vehículo no disponible'; }

  reload(): void {
    const vehicles = this.garage.reload();
    this.status.set(this.store.reload() && vehicles ? 'Servicios actualizados desde el almacenamiento local.' : 'No se pudieron actualizar los servicios.');
  }

  save(dialog: HTMLDialogElement): void {
    try {
      if (!this.store.reload() || !this.garage.reload()) throw new Error('No se pudo leer el registro local.');
      if (!this.garage.vehicles().some(row => row.id === this.vehicleId)) throw new Error('Selecciona un vehículo guardado.');
      const entry = { id: crypto.randomUUID(), vehicleId: this.vehicleId, title: label(this.title), date: checkDate(this.date) };
      const records = this.store.records();
      this.store.save({ ...records, services: [entry, ...records.services] });
      this.title = '';
      this.date = '';
      dialog.close();
      this.status.set('Servicio guardado.');
    } catch (error) { this.error.set((error as Error).message); }
  }

  remove(id: string): void {
    try {
      if (!this.store.reload()) throw new Error('No se pudo leer el registro local.');
      const records = this.store.records();
      this.store.save({ ...records, services: records.services.filter(row => row.id !== id) });
      this.removing.set(null);
      this.status.set('Servicio eliminado.');
    } catch (error) { this.status.set((error as Error).message); }
  }
}
