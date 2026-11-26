import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonCard, IonIcon } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { label } from '../ap3/records';
import { AttachmentList } from './attachments';
import { categories, documentTypes, fuels, type Category, type DocumentType, type Fuel, type LogEntry, type LogKind } from './model';
import { dueAt, fixed, maintenanceBases, money, plannedDue, reading, today } from './rules';
import { WorkspaceStore } from './store';

type Field = { name: string; label: string; input?: 'text' | 'date' | 'numeric' | 'decimal' | 'check' | 'multiline'; required?: boolean; values?: readonly string[] };

const forms: Record<LogKind, { title: string; singular: string; icon: string; description: string; fields: Field[] }> = {
  fuel: { title: 'Combustible', singular: 'repostaje', icon: 'speedometer-outline', description: 'Registra litros, kilometraje y coste para medir el consumo.', fields: [
    { name: 'date', label: 'Fecha', input: 'date', required: true },
    { name: 'km', label: 'Kilometraje', input: 'numeric', required: true },
    { name: 'fuel', label: 'Combustible', values: fuels.filter(fuel => fuel !== 'Eléctrico'), required: true },
    { name: 'liters', label: 'Litros', input: 'decimal', required: true },
    { name: 'cost', label: 'Importe en pesos (RD$)', input: 'decimal', required: true },
    { name: 'station', label: 'Estación' }, { name: 'full', label: 'Tanque lleno', input: 'check' },
  ] },
  plans: { title: 'Planes de mantenimiento', singular: 'plan', icon: 'calendar-outline', description: 'Anticipa el próximo servicio por fecha o kilometraje.', fields: [
    { name: 'title', label: 'Nombre del plan', required: true },
    { name: 'category', label: 'Categoría', values: categories, required: true },
    { name: 'intervalKm', label: 'Cada cuántos kilómetros', input: 'numeric' },
    { name: 'intervalMonths', label: 'Cada cuántos meses', input: 'numeric' },
    { name: 'baseKm', label: 'Kilometraje de partida', input: 'numeric' },
    { name: 'baseDate', label: 'Fecha de partida', input: 'date' },
  ] },
  documents: { title: 'Documentos', singular: 'documento', icon: 'document-text-outline', description: 'Organiza comprobantes y vigila el vencimiento de tus documentos.', fields: [
    { name: 'title', label: 'Nombre del documento', required: true },
    { name: 'type', label: 'Tipo', values: documentTypes, required: true },
    { name: 'date', label: 'Fecha de emisión', input: 'date', required: true },
    { name: 'expiry', label: 'Fecha de vencimiento', input: 'date' },
    { name: 'notes', label: 'Notas', input: 'multiline' },
  ] },
};

@Component({
  selector: 'gt-vehicle-log',
  imports: [Frame, FormsModule, RouterLink, IonCard, IonIcon, AttachmentList],
  template: `
    <gt-frame returnPath="/inicio" returnLabel="Volver al inicio">
      <header class="page-heading section-heading">
        <h1>{{ form.title }}</h1>
        @if (active().length) {
          <button class="primary-control" type="button" (click)="edit(null, editor)"><ion-icon name="add-outline" aria-hidden="true" /> Añadir {{ form.singular }}</button>
        }
      </header>
      <p class="workspace-intro">{{ form.description }}</p>
      @if (store.unavailable()) {
        <p class="panel notice" role="alert">El almacenamiento local no está disponible.</p>
      } @else if (!store.data().vehicles.length) {
        <p class="panel notice">Registra primero un vehículo en <a routerLink="/garaje">Mi garaje</a>.</p>
      } @else {
        <div class="workspace-filters">
          <label>Vehículo <select aria-label="Vehículo" [ngModel]="vehicle()" (ngModelChange)="vehicle.set($event)">
            <option value="">Todos</option>
            @for (item of store.data().vehicles; track item.id) { <option [value]="item.id">{{ item.name }}</option> }
          </select></label>
          @if (kind === 'documents') {
            <label>Buscar <input type="search" placeholder="Nombre o tipo" [ngModel]="query()" (ngModelChange)="query.set($event)" /></label>
          }
        </div>
        <p class="ap3-feedback" role="status">{{ status() }}</p>
        @if (!rows().length) { <p class="panel notice">Aquí aparecerán tus registros cuando añadas el primero.</p> }
        <div class="workspace-grid">
          @for (item of rows(); track item.id) {
            <ion-card class="panel workspace-card">
              <div class="workspace-card-head">
                <span class="row-icon"><ion-icon [name]="form.icon" aria-hidden="true" /></span>
                <div><h2>{{ heading(item) }}</h2><p>{{ names().get(item.vehicleId) }}</p></div>
              </div>
              <p>{{ summary(item) }}</p>
              @if (kind === 'documents') { <gt-attachment-list owner="document" [parentId]="item.id" /> }
              <div class="form-actions">
                @if (removing() === item.id) {
                  <button class="text-control danger-control" type="button" (click)="remove(item.id)">Confirmar eliminación</button>
                  <button class="text-control" type="button" (click)="removing.set('')">Conservar</button>
                } @else {
                  <button class="text-control" type="button" (click)="edit(item, editor)" [attr.aria-label]="'Editar ' + heading(item)">Editar</button>
                  <button class="text-control danger-control" type="button" (click)="removing.set(item.id)" [attr.aria-label]="'Eliminar ' + heading(item)">Eliminar</button>
                }
              </div>
            </ion-card>
          }
        </div>
      }
      <dialog #editor class="ap3-dialog" aria-labelledby="log-title">
        <form class="garage-form" (ngSubmit)="save(editor)">
          <h2 id="log-title">{{ editing ? 'Editar' : 'Añadir' }} {{ form.singular }}</h2>
          <label>Vehículo <select aria-label="Vehículo del registro" name="vehicleId" [(ngModel)]="draft['vehicleId']" required>
            <option value="">Selecciona un vehículo</option>
            @for (item of store.data().vehicles; track item.id) {
              @if (!item.archived || item.id === draft['vehicleId']) { <option [value]="item.id">{{ item.name }}</option> }
            }
          </select></label>
          @for (field of form.fields; track field.name) {
            @if (field.values; as values) {
              <label>{{ field.label }} <select [name]="field.name" [(ngModel)]="draft[field.name]" [required]="field.required ?? false">
                @for (value of values; track value) { <option [value]="value">{{ value }}</option> }
              </select></label>
            } @else if (field.input === 'check') {
              <label class="workspace-check"><input type="checkbox" [name]="field.name" [(ngModel)]="tankFull" /> {{ field.label }}</label>
            } @else if (field.input === 'multiline') {
              <label>{{ field.label }} <textarea [name]="field.name" [(ngModel)]="draft[field.name]" maxlength="2000"></textarea></label>
            } @else {
              <label>{{ field.label }} <input [name]="field.name" [type]="field.input === 'date' ? 'date' : 'text'"
                [attr.inputmode]="field.input === 'numeric' || field.input === 'decimal' ? field.input : null"
                [(ngModel)]="draft[field.name]" [required]="field.required ?? false" maxlength="120" /></label>
            }
          }
          @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
          <div class="form-actions">
            <button class="primary-control" type="submit" [disabled]="busy()">Guardar {{ form.singular }}</button>
            <button class="text-control" type="button" (click)="editor.close()" [disabled]="busy()">Cancelar</button>
          </div>
        </form>
      </dialog>
    </gt-frame>`,
})
export class LogPage {
  readonly store = inject(WorkspaceStore);
  private readonly route = inject(ActivatedRoute);
  readonly kind: LogKind = this.route.snapshot.data['kind'];
  readonly form = forms[this.kind];
  readonly vehicle = signal('');
  private readonly bases = computed(() => maintenanceBases(this.store.data().services));
  readonly query = signal('');
  readonly removing = signal('');
  readonly status = signal('');
  readonly error = signal('');
  readonly busy = signal(false);
  readonly active = computed(() => this.store.data().vehicles.filter(row => !row.archived));
  readonly names = computed(() => new Map(this.store.data().vehicles.map(row => [row.id, row.name])));
  readonly rows = computed(() => [...this.store.data()[this.kind]]
    .filter(row => !this.vehicle() || row.vehicleId === this.vehicle())
    .filter(row => !('type' in row) || `${row.title} ${row.type}`.toLowerCase().includes(this.query().trim().toLowerCase()))
    .sort((a, b) => ('date' in b ? b.date : '').localeCompare('date' in a ? a.date : '')));
  editing = '';
  private draftRevision = -1;
  draft: Record<string, string> = {};
  tankFull = false;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => this.vehicle.set(params.get('vehiculo') ?? ''));
  }

  edit(item: LogEntry | null, dialog: HTMLDialogElement) {
    this.draftRevision = this.store.version();
    this.editing = item?.id ?? '';
    this.error.set('');
    const preferred = this.vehicle() || this.store.data().primary;
    const active = this.active();
    this.draft = { vehicleId: active.find(row => row.id === preferred)?.id || active[0]?.id || '',
      date: today(), fuel: 'Gasolina', category: 'General', type: 'Seguro' };
    if (item) this.draft = { ...this.draft, ...Object.fromEntries(Object.entries(item).map(([key, value]) => [key, String(value ?? '')])) };
    this.tankFull = item !== null && 'full' in item && item.full;
    if (item && 'ml' in item) {
      this.draft['liters'] = String(item.ml / 1000);
      this.draft['cost'] = String(item.cents / 100);
    }
    dialog.showModal();
  }

  heading(item: LogEntry): string {
    return 'title' in item ? item.title : item.station || item.fuel;
  }

  summary(item: LogEntry): string {
    if ('ml' in item) return `${item.date} · ${item.km.toLocaleString('es-DO')} km · ${item.ml / 1000} L · ${money(item.cents)} · ${item.full ? 'Tanque lleno' : 'Carga parcial'}`;
    if ('type' in item) {
      const expiry = item.expiry ? ` · vence ${item.expiry} (${dueAt(item.expiry, undefined, 0).status})` : '';
      return `${item.type} · ${item.date}${expiry}${item.notes ? ' · ' + item.notes : ''}`;
    }
    const data = this.store.data();
    const vehicle = data.vehicles.find(row => row.id === item.vehicleId);
    if (!vehicle) return 'Vehículo no disponible';
    const alert = plannedDue(item, vehicle, this.bases());
    return [item.category, alert.status, alert.date, alert.km === undefined ? '' : alert.km.toLocaleString('es-DO') + ' km'].filter(Boolean).join(' · ');
  }

  async save(dialog: HTMLDialogElement) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const d = this.draft;
      const base = { id: this.editing || crypto.randomUUID(), vehicleId: d['vehicleId'] ?? '' };
      const name = d['title'] ?? '';
      const version = this.editing ? this.draftRevision : undefined;
      if (!this.editing && !this.active().some(vehicle => vehicle.id === base.vehicleId))
        throw new Error('Selecciona un vehículo activo.');
      if (this.kind === 'fuel') {
        const row = { ...base, date: d['date'] ?? '', km: fixed(d['km'] ?? '', 0, 'Kilometraje'),
          ml: fixed(d['liters'] ?? '', 3, 'Litros', 1), cents: fixed(d['cost'] ?? '', 2, 'Importe', 1),
          full: this.tankFull, fuel: d['fuel'] as Fuel, station: (d['station'] ?? '').trim() };
        await this.store.update(data => ({ ...data, fuel: [row, ...data.fuel.filter(item => item.id !== row.id)],
          vehicles: data.vehicles.map(item => item.id === row.vehicleId ? { ...item, km: Math.max(item.km, row.km) } : item) }), version);
      } else if (this.kind === 'plans') {
        const row = { ...base, title: label(name), category: d['category'] as Category, baseDate: d['baseDate'] || undefined,
          baseKm: reading(d['baseKm'] ?? '', 'Kilometraje de partida'), intervalKm: reading(d['intervalKm'] ?? '', 'Intervalo de kilómetros'),
          intervalMonths: reading(d['intervalMonths'] ?? '', 'Intervalo de meses') };
        await this.store.update(data => ({ ...data, plans: [row, ...data.plans.filter(item => item.id !== row.id)] }), version);
      } else {
        const row = { ...base, title: label(name), date: d['date'] ?? '', type: d['type'] as DocumentType,
          expiry: d['expiry'] || undefined, notes: (d['notes'] ?? '').trim() };
        await this.store.update(data => ({ ...data, documents: [row, ...data.documents.filter(item => item.id !== row.id)] }), version);
      }
      dialog.close();
      this.status.set('Registro guardado.');
    } catch (error) { this.error.set((error as Error).message); }
    finally { this.busy.set(false); }
  }

  async remove(id: string) {
    try {
      await this.store.update(data => ({ ...data, [this.kind]: data[this.kind].filter(item => item.id !== id),
        attachments: this.kind === 'documents' ? data.attachments.filter(file => file.owner !== 'document' || file.parentId !== id) : data.attachments }));
      this.removing.set('');
      this.status.set('Registro eliminado.');
    } catch (error) { this.status.set((error as Error).message); }
  }
}
