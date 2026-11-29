import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonCard } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { ThemeService } from '../theme.service';
import { Reminders } from './reminders';
import { exportFile, isAndroid, platform, transferFile } from './platform';
import { WorkspaceStore } from './store';
import { archiveLimit } from './zip-codec';
import type { ThemeMode, Workspace } from './model';
import { today } from './rules';
import { SyncService } from '../ap4/sync.service';
import { NetworkService } from '../ap4/network.service';

@Component({
  selector: 'gt-settings',
  imports: [Frame, IonCard, FormsModule],
  template: `
    <gt-frame returnPath="/inicio" returnLabel="Volver al inicio">
      <header class="page-heading"><h1>Configuración</h1></header>
      <p class="ap3-feedback" role="status">{{ status() }}</p>
      <ion-card class="panel workspace-card">
        <h2>Apariencia y avisos</h2>
        <div class="workspace-filters">
          <label>Tema <select aria-label="Tema" [disabled]="busy()" [ngModel]="theme.preference()" (ngModelChange)="changeTheme($event)">
            <option value="system">Según el sistema</option><option value="light">Claro</option><option value="dark">Oscuro</option>
          </select></label>
        </div>
        @if (android) {
          <label class="workspace-check">
            <input #toggle type="checkbox" [checked]="store.data().reminders" [disabled]="busy() || store.unavailable()" (change)="changeReminders(toggle)" />
            Avisos de mantenimiento y vencimientos
          </label>
          <button type="button" class="text-control" (click)="openNotificationSettings()">Ajustes de notificaciones de Android</button>
          <p>Revisión periódica aproximada cada 12 horas. El kilometraje se toma de la última lectura registrada.</p>
          @if (reminders.error()) { <p class="form-error" role="alert">{{ reminders.error() }}</p> }
        } @else { <p>Las notificaciones del sistema están disponibles en Android. Puedes consultar los vencimientos desde Inicio.</p> }
        <p class="workspace-muted">Formato de República Dominicana · pesos y kilómetros.</p>
      </ion-card>
      <ion-card class="panel workspace-card">
        <h2>Informe PDF de mantenimiento</h2>
        @if (store.data().vehicles.length) {
          <div class="workspace-filters"><label>Vehículo del informe <select aria-label="Vehículo del informe" [ngModel]="selected()" (ngModelChange)="vehicle.set($event)">
            @for (item of store.data().vehicles; track item.id) { <option [value]="item.id">{{ item.name }}</option> }
          </select></label></div>
          <div class="form-actions">
            <button class="primary-control" type="button" [disabled]="busy()" (click)="pdf(false)">Guardar PDF</button>
            @if (android) { <button class="text-control" type="button" [disabled]="busy()" (click)="pdf(true)">Compartir PDF</button> }
          </div>
        } @else { <p>Registra un vehículo para exportar sus servicios.</p> }
      </ion-card>
      <ion-card class="panel workspace-card">
        <h2>Copias de seguridad</h2>
        <p>El ZIP guarda los datos, las fotografías, los adjuntos y las preferencias. El archivo se guarda sin cifrado.</p>
        <div class="form-actions">
          <button class="primary-control" type="button" [disabled]="busy() || store.unavailable()" (click)="exportBackup()">Exportar ZIP</button>
          @if (android) { <button class="text-control" type="button" [disabled]="busy() || store.unavailable()" (click)="exportBackup(true)">Compartir ZIP</button> }
          <button class="text-control" type="button" [disabled]="busy() || store.unavailable()" (click)="choose(picker, confirmation)">Abrir respaldo</button>
          <input #picker hidden type="file" accept=".zip,application/zip" (change)="picked(picker, confirmation)" />
        </div>
      </ion-card>
      <ion-card class="panel workspace-card">
        <h2>Sincronización de laboratorio</h2>
        <label class="workspace-check">
          <input #lab type="checkbox" [checked]="store.lab().enabled" [disabled]="busy() || store.unavailable()"
            (change)="changeLab(lab)" /> Activar laboratorio AP4
        </label>
        <p>Usa solo datos ficticios. Se envía una copia de las altas hechas en este laboratorio y de los servicios de esos vehículos. Las ediciones y eliminaciones son locales.</p>
        @if (store.lab().enabled) {
          <p>Receptor {{ sync.destination() === 'available' ? 'disponible' : sync.destination() === 'unavailable' ? 'no disponible' : 'sin verificar' }}.</p>
          @if (store.lab().lastReceipt; as receipt) {
            <p>Última alta confirmada por el receptor · {{ receipt.kind === 'vehicle' ? 'Vehículo' : 'Mantenimiento' }}.</p>
          }
          @if (sync.state() === 'retry' || sync.state() === 'blocked') {
            <button class="text-control" type="button" [disabled]="network.connected() !== true" (click)="sync.retry()">Reintentar sincronización</button>
          }
        }
      </ion-card>
      <a class="text-control" href="assets/vehiculos/creditos.html">Créditos de las fotografías</a>
      @if (canSample() && !store.unavailable()) {
        <ion-card class="panel workspace-card">
          <h2>Datos de presentación</h2>
          <p>Carga registros ficticios de vehículos, talleres, repostajes y documentos con fotografías licenciadas. Disponible cuando el garaje está vacío.</p>
          <button class="text-control" type="button" [disabled]="busy()" (click)="loadSamples()">Cargar datos de presentación</button>
        </ion-card>
      }
      <dialog #confirmation class="ap3-dialog" aria-label="Confirmar restauración" (close)="pending.set(null)">
        @if (pending(); as item) {
          <h2>Restaurar copia</h2>
          <p>El ZIP superó la revisión de integridad. Contiene {{ item.data.vehicles.length }} vehículos, {{ item.data.services.length }} servicios, {{ item.data.fuel.length }} repostajes, {{ item.data.photos.length }} fotos y {{ item.data.attachments.length }} adjuntos.</p>
          <p>Al continuar se reemplazarán los datos actuales de esta instalación.</p>
          <div class="form-actions">
            <button class="primary-control" type="button" [disabled]="busy()" (click)="applyBackup(confirmation)">Restaurar datos</button>
            <button class="text-control" type="button" [disabled]="busy()" (click)="confirmation.close()">Cancelar</button>
          </div>
          @if (restoreError()) { <p class="form-error" role="alert">{{ restoreError() }}</p> }
        }
      </dialog>
    </gt-frame>`,
})
export class Settings {
  readonly store = inject(WorkspaceStore);
  readonly theme = inject(ThemeService);
  readonly reminders = inject(Reminders);
  readonly sync = inject(SyncService);
  readonly network = inject(NetworkService);
  readonly android = isAndroid;
  readonly status = signal('');
  readonly restoreError = signal('');
  readonly busy = signal(false);
  readonly vehicle = signal('');
  readonly pending = signal<{ data: Workspace; revision: number } | null>(null);
  readonly canSample = computed(() => !this.store.data().vehicles.length);
  readonly selected = computed(() => {
    const data = this.store.data();
    return this.vehicle() || data.primary || data.vehicles[0]?.id || '';
  });

  changeTheme(theme: ThemeMode) { void this.run(() => this.theme.set(theme), 'Tema guardado.'); }

  async changeLab(input: HTMLInputElement) {
    const enabled = input.checked;
    await this.run(() => this.store.enableLab(enabled), enabled ? 'Laboratorio activado.' : 'Laboratorio en pausa. Las operaciones pendientes se conservaron.');
    input.checked = this.store.lab().enabled;
  }

  async openNotificationSettings() {
    try { await platform.notificationSettings(); }
    catch (error) { this.status.set((error as Error).message); }
  }

  async changeReminders(input: HTMLInputElement) {
    const enabled = input.checked;
    await this.run(() => this.reminders.set(enabled), enabled ? 'Avisos activados.' : 'Avisos desactivados.');
    input.checked = this.store.data().reminders;
  }

  async pdf(share: boolean) {
    const data = this.store.data();
    const vehicle = data.vehicles.find(row => row.id === this.selected());
    if (!vehicle) return;
    await this.run(async () => {
      const { historyPdf } = await import('./pdf');
      const file = await historyPdf(vehicle, data.services);
      return exportFile(file, `GarageTitan-Historial-${today()}.pdf`, share ? 'share' : 'save');
    }, share ? 'Selector para compartir abierto.' : 'PDF generado.');
  }

  async exportBackup(share = false) {
    await this.run(async () => {
      const { backup } = await import('./archive');
      return exportFile(await backup(this.store.data()), `GarageTitan-Ionic-${today()}.zip`, share ? 'share' : 'save');
    },
      share ? 'Selector para compartir abierto.' : 'Respaldo ZIP guardado.');
  }

  choose(input: HTMLInputElement, dialog: HTMLDialogElement) {
    if (!isAndroid) { input.click(); return; }
    void this.preview(transferFile(platform.openFile({ mime: 'application/zip', limit: archiveLimit })), dialog);
  }

  picked(input: HTMLInputElement, dialog: HTMLDialogElement) {
    const file = input.files?.item(0);
    if (file) void this.preview(Promise.resolve(file), dialog);
    input.value = '';
  }

  private async preview(pending: Promise<Blob | undefined>, dialog: HTMLDialogElement) {
    this.restoreError.set('');
    const revision = this.store.version();
    await this.run(async () => {
      const file = await pending;
      if (!file) return false;
      const { restore } = await import('./archive');
      const result = await restore(file);
      this.pending.set({ data: result.data, revision });
      dialog.showModal();
      return true;
    }, 'Respaldo verificado.');
  }

  async applyBackup(dialog: HTMLDialogElement) {
    const item = this.pending();
    if (!item) return;
    this.busy.set(true);
    this.restoreError.set('');
    try {
      await this.store.update(() => item.data, item.revision);
      dialog.close();
      this.status.set('Copia restaurada.');
    } catch (error) { this.restoreError.set((error as Error).message); }
    finally { this.busy.set(false); }
  }

  async loadSamples() {
    await this.run(async () => {
      const { sampleData } = await import('./sample');
      const sample = await sampleData();
      await this.store.update(current => {
        if (current.vehicles.length) throw new Error('Los datos actuales se conservaron.');
        return { ...sample, theme: current.theme, reminders: current.reminders };
      });
    }, 'Datos de presentación cargados.');
  }

  private async run(task: () => Promise<boolean | void>, success: string) {
    if (this.busy()) return;
    this.busy.set(true);
    this.status.set('');
    try { this.status.set((await task()) === false ? 'Operación cancelada.' : success); }
    catch (error) { this.status.set((error as Error).message); }
    finally { this.busy.set(false); }
  }
}
