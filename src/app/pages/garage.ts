import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonCard, IonIcon, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonList, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { LongPress } from '../ap3/long-press';
import { PullRefresh } from '../ap3/pull-refresh';
import { WorkspaceStore } from '../workspace/store';
import { fuels, type Fuel } from '../workspace/model';
import { reading } from '../workspace/rules';
import { Frame } from '../frame';
import { GarageStore } from '../garage.store';
import { type Vehicle, vehicleFromInput } from '../data/vehicles';

@Component({
  selector: 'gt-garage',
  imports: [Frame, IonCard, IonIcon, FormsModule, DecimalPipe, RouterLink, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonList,
    IonRefresher, IonRefresherContent, LongPress, PullRefresh],
  template: `
    <gt-frame returnPath="/inicio" returnLabel="Volver al inicio">
      <ion-refresher slot="fixed" gtPullRefresh (reload)="$event(reload())">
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
        <div class="workspace-filters">
          <label>Vehículos <select aria-label="Vehículos" [ngModel]="archived()" (ngModelChange)="archived.set($event === 'true')">
            <option value="false">Activos</option><option value="true">Archivados</option>
          </select></label>
        </div>
        <h2>Vehículos guardados</h2>
        @if (vehicles().length === 0) { <p class="panel notice">{{ archived() ? 'No hay vehículos archivados.' : 'Añade tu primer vehículo para iniciar el registro.' }}</p> }
        <ion-list class="ap3-list garage-list" aria-label="Vehículos guardados">
          @for (vehicle of vehicles(); track vehicle.id) {
            <ion-card class="panel ap3-record">
              <ion-item-sliding #sliding>
                <ion-item lines="none">
                  <div class="ap3-record-content">
                    <button type="button" class="ap3-row" gtLongPress (gtLongPress)="openActions(vehicle, actions)"
                      (click)="consult(vehicle)" [attr.aria-label]="'Consultar ' + vehicle.name">
                      @if (photo(vehicle.photoId); as image) { <img loading="lazy" decoding="async" class="workspace-vehicle-thumb" [src]="image" alt="" /> }
                      @else { <span class="row-icon"><ion-icon name="car-outline" aria-hidden="true" /></span> }
                      <span><strong>{{ vehicle.name }}</strong><small>{{ vehicle.km | number }} km</small></span>
                    </button>
                    <div class="ap3-row-actions">
                      @if (removing() === vehicle.id) {
                        <p>¿Eliminar este vehículo, sus servicios, fotos, repostajes, documentos y planes?</p>
                        <button class="text-control danger-control" type="button" (click)="remove(vehicle.id)">Confirmar eliminación</button>
                        <button class="text-control" type="button" (click)="removing.set(null)">Conservar vehículo</button>
                      } @else {
                        <a class="text-control connect-link" routerLink="/connect" [queryParams]="{ vehiculo: vehicle.id }">Compartir ficha</a>
                        <button class="text-control" type="button" (click)="edit(vehicle, editor)">Editar</button>
                        <button class="text-control" type="button" (click)="archive(vehicle)">{{ vehicle.archived ? 'Reactivar' : 'Archivar' }}</button>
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
            <div class="workspace-fields">
              <label>Marca <input name="brand" [(ngModel)]="draft.brand" maxlength="64" /></label>
              <label>Modelo <input name="model" [(ngModel)]="draft.model" maxlength="64" /></label>
              <label>Año <input name="year" [(ngModel)]="year" inputmode="numeric" /></label>
              <label>Versión <input name="trim" [(ngModel)]="draft.trim" maxlength="64" /></label>
              <label>Motor <input name="engine" [(ngModel)]="draft.engine" maxlength="64" /></label>
              <label>Combustible <select name="fuel" [(ngModel)]="draft.fuel">
                <option [ngValue]="undefined">Sin indicar</option>
                @for (fuel of fuels; track fuel) { <option [value]="fuel">{{ fuel }}</option> }
              </select></label>
              <label>Placa <input name="plate" [(ngModel)]="draft.plate" maxlength="64" /></label>
              <label>Foto de portada <select name="photoId" [(ngModel)]="draft.photoId">
                <option [ngValue]="undefined">Sin portada</option>
                @for (item of workshop.data().photos; track item.id) {
                  @if (item.vehicleId === editing()) { <option [value]="item.id">{{ item.title }}</option> }
                }
              </select></label>
            </div>
            <label>Notas <textarea name="notes" [(ngModel)]="draft.notes" maxlength="2000"></textarea></label>
            @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
            <div class="form-actions">
              <button class="primary-control" type="submit" [disabled]="saving()">Guardar vehículo</button>
              <button class="text-control" type="button" (click)="editor.close()">{{ editing() ? 'Cancelar edición' : 'Cancelar' }}</button>
            </div>
          </form>
        </dialog>
        <dialog #actions class="ap3-dialog" aria-label="Acciones del vehículo" (close)="selected.set(null)">
          @if (selected(); as vehicle) {
            <h2>{{ vehicle.name }}</h2>
            <p>{{ vehicle.km | number }} km · Acciones del vehículo</p>
            @if (vehicle.brand || vehicle.model || vehicle.year) { <p>{{ vehicle.brand }} {{ vehicle.model }} {{ vehicle.year }} {{ vehicle.trim }}</p> }
            @if (vehicle.engine || vehicle.fuel || vehicle.plate) { <p>{{ vehicle.engine }} {{ vehicle.fuel }} {{ vehicle.plate }}</p> }
            @if (vehicle.notes) { <p>{{ vehicle.notes }}</p> }
            <nav class="ap3-actions" aria-label="Acciones disponibles">
              <a class="text-control connect-link" routerLink="/servicios" [queryParams]="{ vehiculo: vehicle.id }" (click)="actions.close()">Consultar servicios</a>
              <button class="text-control" type="button" (click)="actions.close(); edit(vehicle, editor)">Editar vehículo</button>
              <a class="text-control connect-link" routerLink="/connect" [queryParams]="{ vehiculo: vehicle.id }" (click)="actions.close()">Compartir ficha</a>
              @if (!vehicle.archived) {
                <button class="text-control" type="button" (click)="actions.close(); makePrimary(vehicle)">Usar como principal</button>
              }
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
  readonly workshop = inject(WorkspaceStore);
  readonly archived = signal(false);
  readonly vehicles = computed(() => this.store.vehicles().filter(row => Boolean(row.archived) === this.archived()));
  readonly fuels = fuels;
  draft: { brand?: string; model?: string; trim?: string; engine?: string; fuel?: Fuel; plate?: string; notes?: string; photoId?: string } = {};
  year = '';
  photo(id: string | undefined) { return this.workshop.data().photos.find(row => row.id === id)?.image; }

  readonly selected = signal<Vehicle | null>(null);
  readonly error = signal('');
  readonly status = signal('');
  readonly editing = signal<string | null>(null);
  readonly removing = signal<string | null>(null);
  name = '';
  km = '';
  private draftRevision = -1;
  readonly saving = signal(false);

  async submit(editor: HTMLDialogElement): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      if (!await this.store.reload()) throw new Error('No se pudo leer el garaje.');
      const id = this.editing();
      if (id && !this.store.vehicles().some(row => row.id === id)) throw new Error('El vehículo ya no está disponible.');
      const previous = this.store.vehicles().find(row => row.id === id);
      const vehicle = { ...previous, ...vehicleFromInput(id ?? crypto.randomUUID(), this.name, this.km.trim()),
        ...this.draft, year: reading(this.year, 'Año') };
      await this.store.save(id ? this.store.vehicles().map(row => row.id === id ? vehicle : row) : [...this.store.vehicles(), vehicle],
        id ? this.draftRevision : undefined, id ? undefined : vehicle.id);
      editor.close();
      this.status.set('Vehículo guardado.');
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'No se pudo guardar.'); }
    finally { this.saving.set(false); }
  }

  edit(vehicle: Vehicle | null, editor: HTMLDialogElement): void {
    this.draftRevision = this.workshop.version();
    this.editing.set(vehicle?.id ?? null);
    this.name = vehicle?.name ?? '';
    this.year = vehicle?.year ? String(vehicle.year) : '';
    this.draft = { brand: vehicle?.brand, model: vehicle?.model, trim: vehicle?.trim, engine: vehicle?.engine,
      fuel: vehicle?.fuel, plate: vehicle?.plate, notes: vehicle?.notes, photoId: vehicle?.photoId };
    this.km = vehicle ? String(vehicle.km) : '';
    this.removing.set(null);
    this.error.set('');
    editor.showModal();
  }

  async reload(): Promise<void> {
    this.status.set(await this.store.reload() ? 'Garaje actualizado desde el almacenamiento local.' : 'No se pudo actualizar el garaje.');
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

  async remove(id: string): Promise<void> {
    try {
      if (!await this.store.reload()) throw new Error('No se pudo leer el garaje.');
      await this.workshop.update(data => {
        const attachmentIds = new Set([
          ...data.services.filter(row => row.vehicleId === id).map(row => 'service:' + row.id),
          ...data.documents.filter(row => row.vehicleId === id).map(row => 'document:' + row.id),
        ]);
        return { ...data, vehicles: data.vehicles.filter(row => row.id !== id), services: data.services.filter(row => row.vehicleId !== id),
          photos: data.photos.filter(row => row.vehicleId !== id), fuel: data.fuel.filter(row => row.vehicleId !== id),
          plans: data.plans.filter(row => row.vehicleId !== id), documents: data.documents.filter(row => row.vehicleId !== id),
          attachments: data.attachments.filter(row => !attachmentIds.has(row.owner + ':' + row.parentId)),
          primary: id === data.primary ? '' : data.primary };
      });
      if (this.editing() === id) this.reset();
      this.removing.set(null);
      this.status.set('Vehículo eliminado.');
    } catch (error) { this.status.set(error instanceof Error ? error.message : 'No se pudo eliminar.'); }
  }

  async archive(vehicle: Vehicle) {
    try {
      await this.workshop.update(data => ({ ...data,
        vehicles: data.vehicles.map(row => row.id === vehicle.id ? { ...row, archived: !row.archived } : row),
        primary: data.primary === vehicle.id ? '' : data.primary }));
      this.status.set(vehicle.archived ? 'Vehículo reactivado.' : 'Vehículo archivado.');
    } catch (error) { this.status.set((error as Error).message); }
  }

  async makePrimary(vehicle: Vehicle) {
    try {
      await this.workshop.update(data => ({ ...data, primary: vehicle.id }));
      this.status.set('Vehículo principal guardado.');
    } catch (error) { this.status.set((error as Error).message); }
  }

  reset(): void {
    this.editing.set(null);
    this.name = '';
    this.km = '';
    this.error.set('');
  }
}
