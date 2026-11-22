import { Component, input, signal, viewChild, type ElementRef } from '@angular/core';
import { type GaragePhoto, pinchScale } from './records';

@Component({
  selector: 'gt-photo-viewer',
  template: `
    <dialog #dialog class="ap3-dialog ap3-photo-dialog" aria-label="Visor de fotografía" (close)="reset()">
      <div class="ap3-dialog-head">
        <h2>{{ photo().title }}</h2>
        <button type="button" class="text-control" autofocus (click)="dialog.close()">Cerrar</button>
      </div>
      <div class="ap3-photo-stage" (pointerdown)="start($event)" (pointermove)="move($event)"
        (pointerup)="end($event)" (pointercancel)="end($event)" (lostpointercapture)="end($event)">
        <img [src]="photo().image" [alt]="photo().title" draggable="false"
          [style.transform]="'translate(' + shift().x + 'px,' + shift().y + 'px) scale(' + zoom() + ')'" />
      </div>
      <div class="ap3-zoom-tools">
        <button type="button" class="text-control" aria-label="Reducir imagen" (click)="setZoom(zoom() - .5)">−</button>
        <output aria-label="Nivel de zoom">{{ (zoom() * 100).toFixed(0) }} %</output>
        <button type="button" class="text-control" aria-label="Ampliar imagen" (click)="setZoom(zoom() + .5)">+</button>
        <button type="button" class="text-control" (click)="reset()">Restablecer</button>
      </div>
    </dialog>`,
})
export class PhotoViewer {
  readonly photo = input.required<GaragePhoto>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly zoom = signal(1);
  readonly shift = signal({ x: 0, y: 0 });
  private readonly contacts = new Map<number, { x: number; y: number }>();
  private pinch: { distance: number; zoom: number } | null = null;

  open(): void { this.dialog().nativeElement.showModal(); }

  reset(): void {
    this.contacts.clear();
    this.pinch = null;
    this.setZoom(1);
  }

  setZoom(value: number): void {
    this.zoom.set(Math.max(1, Math.min(4, value)));
    this.shift.set({ x: 0, y: 0 });
  }

  start(event: PointerEvent): void {
    if (event.button !== 0 || this.contacts.size >= 2) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.contacts.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.contacts.size === 2) this.pinch = { distance: this.distance(), zoom: this.zoom() };
  }

  move(event: PointerEvent): void {
    const before = this.contacts.get(event.pointerId);
    if (!before) return;
    this.contacts.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.pinch && this.contacts.size === 2) {
      this.setZoom(pinchScale(this.pinch.zoom, this.pinch.distance, this.distance()));
    } else if (this.zoom() > 1) {
      const stage = event.currentTarget as HTMLElement;
      const limitX = stage.clientWidth * (this.zoom() - 1) / 2;
      const limitY = stage.clientHeight * (this.zoom() - 1) / 2;
      this.shift.update(shift => ({
        x: Math.max(-limitX, Math.min(limitX, shift.x + event.clientX - before.x)),
        y: Math.max(-limitY, Math.min(limitY, shift.y + event.clientY - before.y)),
      }));
    }
  }

  end(event: PointerEvent): void {
    this.contacts.delete(event.pointerId);
    this.pinch = null;
  }

  private distance(): number {
    const [a, b] = [...this.contacts.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
}
