import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonCard, IonIcon, IonList, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { GarageStore } from '../garage.store';
import { checkImage, label, maxPhotoBytes } from '../ap3/records';
import { PhotoViewer } from '../ap3/photo-viewer';
import { PullRefresh } from '../ap3/pull-refresh';
import { isAndroid, photoFromBlob, platform, transferFile } from '../workspace/platform';
import { WorkspaceStore } from '../workspace/store';
import { WorkshopStore } from '../ap3/workshop.store';

@Component({
  selector: 'gt-gallery',
  imports: [Frame, FormsModule, RouterLink, IonCard, IonIcon, IonList,
    IonRefresher, IonRefresherContent, PhotoViewer, PullRefresh],
  template: `
    <gt-frame returnPath="/garaje" returnLabel="Volver al garaje">
      <ion-refresher slot="fixed" gtPullRefresh (reload)="$event(reload())">
        <ion-refresher-content pullingIcon="arrow-down-circle-outline" pullingText="Desliza para actualizar" refreshingText="Leyendo fotos…" />
      </ion-refresher>
      <header class="page-heading section-heading">
        <h1>Galería</h1>
        @if (garage.vehicles().length && !store.unavailable()) {
          <button type="button" class="primary-control section-action" (click)="form.showModal()">
            <ion-icon name="camera-outline" aria-hidden="true" /> Añadir foto
          </button>
        }
      </header>
      <ion-card class="hero catalog-hero">
        <div class="hero-copy"><p class="hero-title">Fotos del garaje</p>
          <p class="hero-caption">{{ store.records().photos.length }} {{ store.records().photos.length === 1 ? 'imagen guardada' : 'imágenes guardadas' }}</p></div>
        <div class="hero-art" aria-hidden="true"><ion-icon name="images-outline" /></div>
      </ion-card>
      @if (store.unavailable()) {
        <p class="panel notice" role="alert">No se pudo leer la galería. Los datos originales se conservaron.</p>
      }
      @if (!garage.vehicles().length) {
        <p class="panel notice">Añade un vehículo para asociar sus fotos. <a routerLink="/garaje">Abrir Mi garaje</a></p>
      }
      <h2>Imágenes guardadas</h2>
      @if (!store.records().photos.length) { <p class="panel notice">Aún no hay fotos en la galería.</p> }
      <ion-list class="ap3-list ap3-gallery-grid" aria-label="Imágenes guardadas">
        @for (photo of store.records().photos; track photo.id) {
          <ion-card class="panel ap3-photo-card" role="listitem">
            <button type="button" class="ap3-photo-preview" (click)="viewer.open()" [attr.aria-label]="'Ampliar ' + photo.title">
              <img loading="lazy" decoding="async" [src]="photo.image" alt="" />
              <span><strong>{{ photo.title }}</strong><small>{{ vehicleName(photo.vehicleId) }}</small></span>
              <ion-icon name="expand-outline" aria-hidden="true" />
            </button>
            @if (removing() === photo.id) {
              <div class="ap3-row-actions">
                <button type="button" class="text-control danger-control" (click)="remove(photo.id)">Confirmar eliminación</button>
                <button type="button" class="text-control" (click)="removing.set(null)">Conservar foto</button>
              </div>
            } @else {
              <button type="button" class="text-control danger-control" (click)="removing.set(photo.id)" [attr.aria-label]="'Eliminar ' + photo.title">Eliminar</button>
            }
            <button type="button" class="text-control" (click)="cover(photo.vehicleId, photo.id)"
              [attr.aria-label]="'Usar como portada ' + photo.title">Usar como portada</button>
            <gt-photo-viewer #viewer [photo]="photo" />
          </ion-card>
        }
      </ion-list>
      <button type="button" class="text-control" (click)="reload()">Actualizar galería</button>
      <p class="ap3-feedback" role="status">{{ status() }}</p>
      <dialog #form class="ap3-dialog" aria-label="Añadir foto" (close)="error.set(''); captured = undefined; photoInput.value = ''">
        <form class="garage-form" (ngSubmit)="save(form, photoInput)">
          <h2>Añadir foto</h2>
          <label>Vehículo <select name="vehicle" [(ngModel)]="vehicleId" required>
            <option value="">Selecciona un vehículo</option>
            @for (vehicle of garage.vehicles(); track vehicle.id) { <option [value]="vehicle.id">{{ vehicle.name }}</option> }
          </select></label>
          <label>Título <input name="title" [(ngModel)]="title" maxlength="80" required /></label>
          <label>Imagen <input #photoInput type="file" accept="image/png,image/jpeg,image/webp" /></label>
          @if (android) {
            <button class="text-control" type="button" (click)="takePhoto()" [disabled]="saving()">Tomar foto</button>
            @if (captured) { <p>Fotografía tomada. Guarda para añadirla a la galería.</p> }
          }
          <p class="ap3-feedback">PNG, JPEG o WebP. Las fotos grandes se optimizan hasta 1 MB.</p>
          @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
          <div class="form-actions"><button type="submit" class="primary-control" [disabled]="saving()">Guardar foto</button>
            <button type="button" class="text-control" [disabled]="saving()" (click)="form.close()">Cerrar</button></div>
        </form>
      </dialog>
    </gt-frame>`,
})
export class Gallery {
  readonly store = inject(WorkshopStore);
  readonly garage = inject(GarageStore);
  private readonly workspace = inject(WorkspaceStore);
  readonly android = isAndroid;
  captured?: Blob;
  readonly status = signal('');
  readonly error = signal('');
  readonly saving = signal(false);
  readonly removing = signal<string | null>(null);
  vehicleId = '';
  title = '';

  vehicleName(id: string): string { return this.garage.vehicles().find(row => row.id === id)?.name ?? 'Vehículo no disponible'; }

  async reload(): Promise<void> {
    this.status.set(await this.store.reload() ? 'Galería actualizada desde el almacenamiento local.' : 'No se pudo actualizar la galería.');
  }

  async save(dialog: HTMLDialogElement, input: HTMLInputElement): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      const title = label(this.title);
      const vehicleId = this.vehicleId;
      const file = input.files?.item(0) ?? this.captured;
      if (!file || file.size > 20 * 1024 * 1024) throw new Error('Elige una imagen de hasta 20 MB.');
      const data = checkImage(await photoFromBlob(file, maxPhotoBytes));
      if (!dialog.open) return;
      if (!await this.garage.reload() || !this.garage.vehicles().some(row => row.id === vehicleId))
        throw new Error('Selecciona un vehículo guardado.');
      if (!await this.store.reload()) throw new Error('No se pudo leer la galería.');
      const records = this.store.records();
      await this.store.save({ ...records, photos: [{ id: crypto.randomUUID(), vehicleId, title, image: data }, ...records.photos] });
      this.title = '';
      input.value = '';
      dialog.close();
      this.status.set('Foto guardada.');
    } catch (error) { this.error.set((error as Error).message); }
    finally { this.saving.set(false); }
  }

  async takePhoto() {
    this.saving.set(true);
    this.error.set('');
    try {
      const photo = await transferFile(platform.takePhoto());
      if (photo) this.captured = photo;
    } catch (error) { this.error.set((error as Error).message); }
    finally { this.saving.set(false); }
  }

  async cover(vehicleId: string, photoId: string) {
    try {
      await this.workspace.update(data => ({ ...data, vehicles: data.vehicles.map(row => row.id === vehicleId ? { ...row, photoId } : row) }));
      this.status.set('Foto de portada guardada.');
    } catch (error) { this.status.set((error as Error).message); }
  }

  async remove(id: string): Promise<void> {
    try {
      if (!await this.store.reload()) throw new Error('No se pudo leer la galería.');
      const records = this.store.records();
      await this.store.save({ ...records, photos: records.photos.filter(row => row.id !== id) });
      this.removing.set(null);
      this.status.set('Foto eliminada.');
    } catch (error) { this.status.set((error as Error).message); }
  }
}
