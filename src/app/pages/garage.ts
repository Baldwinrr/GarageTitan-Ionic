import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonCard, IonIcon, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonList, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { LongPress } from '../ap3/long-press';
import { PullRefresh } from '../ap3/pull-refresh';
import { WorkshopStore } from '../ap3/workshop.store';
import { Frame } from '../frame';
import { GarageStore } from '../garage.store';
import { type Vehicle, vehicleFromInput } from '../data/vehicles';

@Component({
  selector: 'gt-garage',
  imports: [Frame, IonCard, IonIcon, FormsModule, DecimalPipe, RouterLink, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonList,
    IonRefresher, IonRefresherContent, LongPress, PullRefresh],
  template: `
    <gt-frame returnPath="/tabs/perfil">
      <ion-refresher slot="fixed" gtPullRefresh (reload)="reload()">
        <ion-refresher-content pullingIcon="arrow-down-circle-outline" pullingText="Desliza para actualizar" refreshingText="Leyendo garaje…" />
      </ion-refresher>
      <header class="page-heading"><p class="eyebrow">REGISTRO LOCAL</p><h1>Mi garaje</h1></header>
      @if (store.unavailable()) {
        <p class="panel notice" role="alert">No se pudo leer el garaje. Los datos originales se conservaron.</p>
      } @else {
        <button type="button" class="primary-control garage-add" (click)="edit(null, editor)">
          <ion-icon name="add-outline" aria-hidden="true" /> Añadir vehículo
        </button>
        <a class="secondary-link panel" routerLink="/connect">
          <span class="row-icon"><ion-icon name="wifi-outline" aria-hidden="true" /></span>
          <span><strong>GarageTitan Connect</strong><small>Recibir una ficha por Wi-Fi Direct</small></span>
          <ion-icon class="link-arrow" name="chevron-forward-outline" aria-hidden="true" />
        </a>
        <h2>Vehículos guardados</h2>
        @if (store.vehicles().length === 0) { <p class="panel notice">Añade tu primer vehículo para iniciar el registro.</p> }
        <ion-list class="ap3-list garage-list" aria-label="Vehículos guardados">
          @for (vehicle of store.vehicles(); track vehicle.id) {
            <ion-card class="panel ap3-record">
              <ion-item-sliding #sliding>
                <ion-item lines="none">
                  <div class="ap3-record-content">
                    <button type="button" class="ap3-row" gtLongPress (gtLongPress)="openActions(vehicle, actions)"
                      (click)="consult(vehicle)" [attr.aria-label]="'Consultar ' + vehicle.name">
                      <span class="row-icon"><ion-icon name="car-outline" aria-hidden="true" /></span>
                      <span><strong>{{ vehicle.name }}</strong><small>{{ vehicle.km | number }} km</small></span>
                    </button>
                    <div class="ap3-row-actions">
                      @if (removing() === vehicle.id) {
                        <p>¿Eliminar este vehículo de tu garaje?</p>
                        <button class="text-control danger-control" type="button" (click)="remove(vehicle.id)">Confirmar eliminación</button>
                        <button class="text-control" type="button" (click)="removing.set(null)">Conservar vehículo</button>
                      } @else {
                        <a class="text-control connect-link" routerLink="/connect" [queryParams]="{ vehiculo: vehicle.id }">Compartir ficha</a>
                        <button class="text-control" type="button" (click)="edit(vehicle, editor)">Editar</button>
                        <button class="text-control danger-control" type="button" (click)="requestRemoval(vehicle.id)" [attr.aria-label]="'Eliminar ' + vehicle.name">Eliminar</button>
                      }
                    </div>
                  </div>
                </ion-item>
                <ion-item-options side="end">
                  <ion-item-option color="danger" (click)="requestRemoval(vehicle.id); sliding.close()">
                    <ion-icon slot="start" name="trash-outline" aria-hidden="true" /> Eliminar
                  </ion-item-option>
                </ion-item-options>
              </ion-item-sliding>
            </ion-card>
          }
        </ion-list>
        <button type="button" class="text-control" (click)="reload()">Actualizar garaje</button>
        <dialog #editor class="ap3-dialog" aria-labelledby="garage-editor-title" (close)="reset()">
          <div class="ap3-dialog-head">
            <h2 id="garage-editor-title">{{ editing() ? 'Editar vehículo' : 'Añadir vehículo' }}</h2>
            <button type="button" class="icon-control" aria-label="Cerrar formulario" autofocus (click)="editor.close()">
              <ion-icon name="close-outline" aria-hidden="true" />
            </button>
          </div>
          <form class="garage-form" (ngSubmit)="submit(editor)">
            <label>Nombre <input name="vehicleName" [(ngModel)]="name" autocomplete="off" maxlength="64" required /></label>
            <label>Kilometraje <input name="vehicleKm" [(ngModel)]="km" autocomplete="off" inputmode="numeric" pattern="[0-9]+" required /></label>
            @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
            <div class="form-actions">
              <button class="primary-control" type="submit">Guardar vehículo</button>
              <button class="text-control" type="button" (click)="editor.close()">{{ editing() ? 'Cancelar edición' : 'Cancelar' }}</button>
            </div>
          </form>
        </dialog>
        <dialog #actions class="ap3-dialog" aria-label="Acciones del vehículo" (close)="selected.set(null)">
          @if (selected(); as vehicle) {
            <h2>{{ vehicle.name }}</h2>
            <p>{{ vehicle.km | number }} km · Acciones del vehículo</p>
            <nav class="ap3-actions" aria-label="Acciones disponibles">
              <a class="text-control connect-link" routerLink="/servicios" [queryParams]="{ vehiculo: vehicle.id }" (click)="actions.close()">Consultar servicios</a>
              <button class="text-control" type="button" (click)="actions.close(); edit(vehicle, editor)">Editar vehículo</button>
              <a class="text-control connect-link" routerLink="/connect" [queryParams]="{ vehiculo: vehicle.id }" (click)="actions.close()">Compartir ficha</a>
              <button class="text-control" type="button" (click)="actions.close()">Cerrar</button>
            </nav>
          }
        </dialog>
        <p class="ap3-feedback" role="status">{{ status() }}</p>
      }
    </gt-frame>
  `,
})
export class Garage {
  readonly store = inject(GarageStore);
  private readonly router = inject(Router);
  private readonly workshop = inject(WorkshopStore);
  readonly selected = signal<Vehicle | null>(null);
  readonly error = signal('');
  readonly status = signal('');
  readonly editing = signal<string | null>(null);
  readonly removing = signal<string | null>(null);
  name = '';
  km = '';

  submit(editor: HTMLDialogElement): void {
    try {
      if (!this.store.reload()) throw new Error('No se pudo leer el garaje.');
      const id = this.editing();
      if (id && !this.store.vehicles().some(row => row.id === id)) throw new Error('El vehículo ya no está disponible.');
      const vehicle = vehicleFromInput(id ?? crypto.randomUUID(), this.name, this.km);
      this.store.save(id ? this.store.vehicles().map(row => row.id === id ? vehicle : row) : [...this.store.vehicles(), vehicle]);
      editor.close();
      this.status.set('Vehículo guardado.');
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'No se pudo guardar.'); }
  }

  edit(vehicle: Vehicle | null, editor: HTMLDialogElement): void {
    this.editing.set(vehicle?.id ?? null);
    this.name = vehicle?.name ?? '';
    this.km = vehicle ? String(vehicle.km) : '';
    this.removing.set(null);
    this.error.set('');
    editor.showModal();
  }

  reload(): void {
    this.status.set(this.store.reload() ? 'Garaje actualizado desde el almacenamiento local.' : 'No se pudo actualizar el garaje.');
  }

  consult(vehicle: Vehicle): void {
    void this.router.navigate(['/servicios'], { queryParams: { vehiculo: vehicle.id } });
  }

  openActions(vehicle: Vehicle, dialog: HTMLDialogElement): void {
    if (dialog.open) return;
    this.selected.set(vehicle);
    dialog.showModal();
  }

  requestRemoval(id: string): void {
    this.error.set('');
    this.removing.set(id);
  }

  remove(id: string): void {
    try {
      if (!this.store.reload()) throw new Error('No se pudo leer el garaje.');
      if (!this.workshop.reload()) throw new Error('No se pudieron comprobar los registros vinculados.');
      const workshop = this.workshop.records();
      if ([...workshop.services, ...workshop.photos].some(record => record.vehicleId === id))
        throw new Error('Conserva este vehículo hasta retirar sus servicios o fotos.');

      this.store.save(this.store.vehicles().filter(row => row.id !== id));
      if (this.editing() === id) this.reset();
      this.removing.set(null);
      this.status.set('Vehículo eliminado.');
    } catch (error) { this.status.set(error instanceof Error ? error.message : 'No se pudo eliminar.'); }
  }

  reset(): void {
    this.editing.set(null);
    this.name = '';
    this.km = '';
    this.error.set('');
  }
}
