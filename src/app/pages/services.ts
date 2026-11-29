import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonCard, IonIcon, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonLabel, IonList, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { GarageStore } from '../garage.store';
import { checkDate, label, type ServiceEntry } from '../ap3/records';
import { PullRefresh } from '../ap3/pull-refresh';
import { WorkshopStore } from '../ap3/workshop.store';
import { WorkspaceStore } from '../workspace/store';
import { AttachmentList } from '../workspace/attachments';
import { categories, type Category } from '../workspace/model';
import { fixed, money, reading, today } from '../workspace/rules';
import { Dictation } from '../workspace/voice';
import { parseDictation } from '../workspace/voice-parser';
import { HistoryTilt } from '../workspace/tilt';

@Component({
  selector: 'gt-services',
  imports: [Frame, FormsModule, RouterLink, IonCard, IonIcon, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonLabel,
    IonList, IonRefresher, IonRefresherContent, PullRefresh, AttachmentList, Dictation, HistoryTilt],
  template: `
    <gt-frame returnPath="/garaje" returnLabel="Volver al garaje">
      <ion-refresher slot="fixed" gtPullRefresh (reload)="$event(reload())">
        <ion-refresher-content pullingIcon="arrow-down-circle-outline" pullingText="Desliza para actualizar" refreshingText="Leyendo servicios…" />
      </ion-refresher>
      <header class="page-heading section-heading">
        <h1>Servicios</h1>
        @if (garage.vehicles().length && !store.unavailable()) {
          <button type="button" class="primary-control section-action" (click)="edit(null, form)">
            <ion-icon name="add-outline" aria-hidden="true" /> Nuevo servicio
          </button>
        }
      </header>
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
      <details class="panel workspace-details">
        <summary>Filtrar historial</summary>
        <div class="workspace-filters">
          <label>Vehículo <select aria-label="Filtrar por vehículo" [ngModel]="filterVehicle()" (ngModelChange)="filterVehicle.set($event)">
            <option value="">Todos</option>
            @for (item of garage.vehicles(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
          </select></label>
          <label>Categoría <select [ngModel]="filterCategory()" (ngModelChange)="filterCategory.set($event)">
            <option value="">Todas</option>
            @for (category of categories; track category) { <option [value]="category">{{ category }}</option> }
          </select></label>
          <label>Buscar <input type="search" [ngModel]="query()" (ngModelChange)="query.set($event)" /></label>
          <label>Orden <select [ngModel]="order()" (ngModelChange)="order.set($event)">
            <option value="new">Más recientes</option><option value="old">Más antiguos</option><option value="cost">Mayor coste</option>
          </select></label>
          <label>Desde <input type="date" [ngModel]="from()" (ngModelChange)="from.set($event)" /></label>
          <label>Hasta <input type="date" [ngModel]="until()" (ngModelChange)="until.set($event)" /></label>
        </div>
        <p>Importe de los servicios mostrados: {{ money(total()) }}</p>
      </details>
      <gt-history-tilt [entries]="rows()" (opened)="inspect($event, details)" />
      <h2>Servicios guardados</h2>
      <p class="ap3-feedback list-feedback" role="status">{{ status() }}</p>
      @if (!rows().length) { <p class="panel notice">Todavía no hay servicios para mostrar.</p> }
      <ion-list class="ap3-list ap3-service-list" aria-label="Servicios guardados">
        @for (entry of rows(); track entry.id) {
          <ion-item-sliding class="panel ap3-service-record" #sliding>
            <ion-item lines="none">
              <span class="row-icon" slot="start"><ion-icon name="construct-outline" aria-hidden="true" /></span>
              <ion-label><h3>{{ entry.title }}</h3><p>{{ vehicleName(entry.vehicleId) }} · {{ entry.date }}</p>
                <p>{{ entry.category }} @if (entry.km !== undefined) { · {{ entry.km }} km } @if (entry.cents !== undefined) { · {{ money(entry.cents) }} }</p>
                @if (removing() === entry.id) {
                  <button type="button" class="text-control danger-control" (click)="remove(entry.id)">Confirmar eliminación</button>
                  <button type="button" class="text-control" (click)="removing.set(null)">Conservar servicio</button>
                } @else {
                  <button type="button" class="text-control" (click)="edit(entry, form)" [attr.aria-label]="'Editar ' + entry.title">Editar</button>
                  <button type="button" class="text-control" (click)="inspect(entry, details)" [attr.aria-label]="'Detalles de ' + entry.title">Ver detalles</button>
                  <button type="button" class="text-control danger-control" (click)="removing.set(entry.id)" [attr.aria-label]="'Eliminar ' + entry.title">Eliminar</button>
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
      <dialog #details class="ap3-dialog" aria-label="Detalle del servicio">
        @if (detail(); as row) {
          <h2>{{ row.title }}</h2>
          <p>{{ vehicleName(row.vehicleId) }} · {{ row.date }}</p>
          @if (row.workshop) { <p>Taller: {{ row.workshop }}</p> }
          @if (row.notes) { <p>{{ row.notes }}</p> }
          @if (row.nextDate || row.nextKm !== undefined) { <p>Próximo servicio: {{ row.nextDate }} {{ row.nextKm === undefined ? '' : ' · ' + row.nextKm + ' km' }}</p> }
          <gt-attachment-list owner="service" [parentId]="row.id" />
        }
        <button class="text-control" type="button" (click)="details.close()">Cerrar</button>
      </dialog>
      <dialog #form class="ap3-dialog" [attr.aria-label]="editing ? 'Editar servicio' : 'Nuevo servicio'" (close)="error.set(''); dictation.cancel()">
        <form class="garage-form" (ngSubmit)="save(form)">
          <h2>{{ editing ? 'Editar servicio' : 'Nuevo servicio' }}</h2>
          <gt-dictation #dictation (confirmed)="applyVoice($event)" />
          <label>Vehículo <select name="vehicle" [(ngModel)]="vehicleId" required>
            <option value="">Selecciona un vehículo</option>
            @for (vehicle of garage.vehicles(); track vehicle.id) { <option [value]="vehicle.id">{{ vehicle.name }}</option> }
          </select></label>
          <label>Concepto <input name="title" [(ngModel)]="title" maxlength="80" required /></label>
          <label>Fecha <input type="date" name="date" [(ngModel)]="date" required /></label>
          <div class="workspace-fields">
            <label>Categoría <select name="category" [(ngModel)]="category">
              @for (item of categories; track item) { <option [value]="item">{{ item }}</option> }
            </select></label>
            <label>Kilometraje <input name="km" inputmode="numeric" [(ngModel)]="km" /></label>
            <label>Coste en pesos (RD$) <input name="cost" inputmode="decimal" [(ngModel)]="cost" /></label>
            <label>Taller <input name="workshop" maxlength="120" [(ngModel)]="workshop" /></label>
            <label>Próxima fecha <input type="date" name="nextDate" [(ngModel)]="nextDate" /></label>
            <label>Próximo kilometraje <input name="nextKm" inputmode="numeric" [(ngModel)]="nextKm" /></label>
          </div>
          <label>Notas <textarea name="notes" maxlength="2000" [(ngModel)]="notes"></textarea></label>
          @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
          <div class="form-actions"><button type="submit" class="primary-control" [disabled]="saving()">Guardar servicio</button>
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
  private readonly workspace = inject(WorkspaceStore);
  private readonly tilt = viewChild(HistoryTilt);
  ionViewWillLeave() { void this.tilt()?.stop(); }
  readonly categories = categories;
  readonly money = money;
  readonly filterVehicle = signal('');
  readonly filterCategory = signal('');
  readonly from = signal('');
  readonly until = signal('');
  readonly query = signal('');
  readonly order = signal('new');
  readonly detail = signal<ServiceEntry | null>(null);
  readonly rows = computed(() => {
    const id = this.selectedVehicle() || this.filterVehicle();
    const query = this.query().toLocaleLowerCase('es-DO').trim();
    return this.store.records().services.filter(row => (!id || row.vehicleId === id) &&
      (!this.filterCategory() || (row.category ?? 'General') === this.filterCategory()) &&
      (!this.from() || row.date >= this.from()) && (!this.until() || row.date <= this.until()) &&
      (!query || [row.title, row.workshop, row.notes].some(value => value?.toLocaleLowerCase('es-DO').includes(query))))
      .sort((a, b) => this.order() === 'cost' ? (b.cents ?? 0) - (a.cents ?? 0) :
        this.order() === 'old' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date) || (b.km ?? 0) - (a.km ?? 0));
  });
  readonly total = computed(() => this.rows().reduce((sum, row) => sum + (row.cents ?? 0), 0));
  readonly status = signal('');
  readonly error = signal('');
  readonly removing = signal<string | null>(null);
  vehicleId = '';
  title = '';
  date = '';
  editing = '';
  private draftRevision = -1;
  readonly saving = signal(false);
  km = '';
  cost = '';
  workshop = '';
  notes = '';
  nextDate = '';
  nextKm = '';
  category: Category = 'General';

  inspect(entry: ServiceEntry, dialog: HTMLDialogElement) {
    this.detail.set(entry);
    dialog.showModal();
  }

  edit(entry: ServiceEntry | null, dialog: HTMLDialogElement) {
    this.draftRevision = this.workspace.version();
    this.editing = entry?.id ?? '';
    this.vehicleId = entry?.vehicleId ?? this.selectedVehicle() ?? this.workspace.data().primary;
    this.title = entry?.title ?? '';
    this.date = entry?.date ?? today();
    this.km = entry?.km === undefined ? '' : String(entry.km);
    this.cost = entry?.cents === undefined ? '' : String(entry.cents / 100);
    this.workshop = entry?.workshop ?? '';
    this.notes = entry?.notes ?? '';
    this.nextDate = entry?.nextDate ?? '';
    this.nextKm = entry?.nextKm === undefined ? '' : String(entry.nextKm);
    this.category = entry?.category ?? 'General';
    dialog.showModal();
  }

  applyVoice(text: string) {
    const fields = parseDictation(text);
    this.title = fields.title || this.title;
    this.cost = fields.cost || this.cost;
    this.km = fields.km || this.km;
    this.category = fields.category;
  }

  vehicleName(id: string): string { return this.garage.vehicles().find(row => row.id === id)?.name ?? 'Vehículo no disponible'; }

  async reload(): Promise<void> {
    this.status.set(await this.store.reload() ? 'Servicios actualizados desde el almacenamiento local.' : 'No se pudieron actualizar los servicios.');
  }

  async save(dialog: HTMLDialogElement): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      if (!await this.store.reload()) throw new Error('No se pudo leer el registro local.');
      if (!this.garage.vehicles().some(row => row.id === this.vehicleId && (!row.archived || this.editing))) throw new Error('Selecciona un vehículo guardado.');
      if (this.editing && !this.store.records().services.some(row => row.id === this.editing)) throw new Error('El servicio ya no está disponible.');
      const entry = { id: this.editing || crypto.randomUUID(), vehicleId: this.vehicleId, title: label(this.title), date: checkDate(this.date),
        category: this.category, km: reading(this.km, 'Kilometraje'), cents: this.cost.trim() ? fixed(this.cost, 2, 'Importe') : undefined,
        workshop: this.workshop.trim(), notes: this.notes.trim(), nextDate: this.nextDate || undefined, nextKm: reading(this.nextKm, 'Próximo kilometraje') };
      const records = this.store.records();
      await this.store.save({ ...records, services: [entry, ...records.services.filter(row => row.id !== entry.id)] },
        this.editing ? this.draftRevision : undefined, this.editing ? undefined : entry.id);
      this.title = '';
      this.date = '';
      dialog.close();
      this.status.set('Servicio guardado.');
    } catch (error) { this.error.set((error as Error).message); }
    finally { this.saving.set(false); }
  }

  async remove(id: string): Promise<void> {
    try {
      if (!await this.store.reload()) throw new Error('No se pudo leer el registro local.');
      const records = this.store.records();
      await this.store.save({ ...records, services: records.services.filter(row => row.id !== id) });
      this.removing.set(null);
      this.status.set('Servicio eliminado.');
    } catch (error) { this.status.set((error as Error).message); }
  }
}
