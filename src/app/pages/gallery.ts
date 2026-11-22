import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonCard, IonFab, IonFabButton, IonIcon, IonList, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { GarageStore } from '../garage.store';
import { checkImage, label, maxPhotoBytes } from '../ap3/records';
import { PhotoViewer } from '../ap3/photo-viewer';
import { PullRefresh } from '../ap3/pull-refresh';
import { WorkshopStore } from '../ap3/workshop.store';

@Component({
  selector: 'gt-gallery',
  imports: [Frame, FormsModule, RouterLink, IonCard, IonFab, IonFabButton, IonIcon, IonList,
    IonRefresher, IonRefresherContent, PhotoViewer, PullRefresh],
  template: `
    <gt-frame returnPath="/garaje" returnLabel="Volver al garaje">
      <ion-refresher slot="fixed" gtPullRefresh (reload)="reload()">
        <ion-refresher-content pullingIcon="arrow-down-circle-outline" pullingText="Desliza para actualizar" refreshingText="Leyendo fotos…" />
      </ion-refresher>
      @if (garage.vehicles().length && !store.unavailable()) {
        <ion-fab slot="fixed" vertical="bottom" horizontal="end">
          <ion-fab-button aria-label="Añadir foto" (click)="form.showModal()"><ion-icon name="camera-outline" aria-hidden="true" /></ion-fab-button>
        </ion-fab>
      }
      <header class="page-heading"><h1>Galería</h1></header>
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
              <img [src]="photo.image" alt="" />
              <span><strong>{{ photo.title }}</strong><small>{{ vehicleName(photo.vehicleId) }}</small></span>
              <ion-icon name="expand-outline" aria-hidden="true" />
            </button>
            @if (removing() === photo.id) {
              <div class="ap3-row-actions">
                <button type="button" class="text-control" (click)="remove(photo.id)">Confirmar eliminación</button>
                <button type="button" class="text-control" (click)="removing.set(null)">Conservar foto</button>
              </div>
            } @else {
              <button type="button" class="text-control" (click)="removing.set(photo.id)" [attr.aria-label]="'Eliminar ' + photo.title">Eliminar</button>
            }
            <gt-photo-viewer #viewer [photo]="photo" />
          </ion-card>
        }
      </ion-list>
      <button type="button" class="text-control" (click)="reload()">Actualizar galería</button>
      <p class="ap3-feedback" role="status">{{ status() }}</p>
      <dialog #form class="ap3-dialog" aria-label="Añadir foto" (close)="error.set('')">
        <form class="garage-form" (ngSubmit)="save(form, photoInput)">
          <h2>Añadir foto</h2>
          <label>Vehículo <select name="vehicle" [(ngModel)]="vehicleId" required>
            <option value="">Selecciona un vehículo</option>
            @for (vehicle of garage.vehicles(); track vehicle.id) { <option [value]="vehicle.id">{{ vehicle.name }}</option> }
          </select></label>
          <label>Título <input name="title" [(ngModel)]="title" maxlength="80" required /></label>
          <label>Imagen <input #photoInput type="file" accept="image/png,image/jpeg,image/webp" required /></label>
          <p class="ap3-feedback">PNG, JPEG o WebP. Máximo 1 MB.</p>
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
  readonly status = signal('');
  readonly error = signal('');
  readonly saving = signal(false);
  readonly removing = signal<string | null>(null);
  vehicleId = '';
  title = '';

  vehicleName(id: string): string { return this.garage.vehicles().find(row => row.id === id)?.name ?? 'Vehículo no disponible'; }

  reload(): void {
    const vehicles = this.garage.reload();
    this.status.set(this.store.reload() && vehicles ? 'Galería actualizada desde el almacenamiento local.' : 'No se pudo actualizar la galería.');
  }

  async save(dialog: HTMLDialogElement, input: HTMLInputElement): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      const title = label(this.title);
      const vehicleId = this.vehicleId;
      const file = input.files?.item(0);
      if (!file || file.size > maxPhotoBytes) throw new Error('Elige una imagen de hasta 1 MB.');
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
        reader.onabort = () => reject(new Error('Se canceló la lectura de la imagen.'));
        reader.readAsDataURL(file);
      });
      const probe = new Image();
      probe.src = checkImage(data);
      await probe.decode().catch(() => { throw new Error('La imagen no se puede abrir.'); });
      if (!dialog.open) return;
      if (!this.garage.reload() || !this.garage.vehicles().some(row => row.id === vehicleId))
        throw new Error('Selecciona un vehículo guardado.');
      if (!this.store.reload()) throw new Error('No se pudo leer la galería.');
      const records = this.store.records();
      this.store.save({ ...records, photos: [{ id: crypto.randomUUID(), vehicleId, title, image: data }, ...records.photos] });
      this.title = '';
      input.value = '';
      dialog.close();
      this.status.set('Foto guardada.');
    } catch (error) { this.error.set((error as Error).message); }
    finally { this.saving.set(false); }
  }

  remove(id: string): void {
    try {
      if (!this.store.reload()) throw new Error('No se pudo leer la galería.');
      const records = this.store.records();
      this.store.save({ ...records, photos: records.photos.filter(row => row.id !== id) });
      this.removing.set(null);
      this.status.set('Foto eliminada.');
    } catch (error) { this.status.set((error as Error).message); }
  }
}
