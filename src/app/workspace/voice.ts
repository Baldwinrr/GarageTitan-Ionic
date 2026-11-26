import { Component, DestroyRef, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { platform, isAndroid } from './platform';

@Component({
  selector: 'gt-dictation',
  imports: [FormsModule],
  template: `
    @if (android) {
      <details class="workspace-details">
        <summary>Dictado por voz</summary>
        <label>Idioma del dictado <select [ngModel]="locale" (ngModelChange)="locale = $event" [ngModelOptions]="{standalone: true}">
          <option value="es-DO">Español · República Dominicana</option><option value="es-US">Español · Estados Unidos</option>
          <option value="es-419">Español · Latinoamérica</option><option value="es-ES">Español · España</option>
        </select></label>
        <label class="workspace-check"><input type="checkbox" [(ngModel)]="offline" [ngModelOptions]="{standalone: true}" /> Usar dictado integrado sin conexión</label>
        <button class="text-control" type="button" (click)="listen()" [disabled]="busy()">Iniciar dictado</button>
        @if (busy() && offline) { <button class="text-control" type="button" (click)="cancel()">Cancelar dictado</button> }
        @if (draft()) {
          <label>Revisar transcripción <textarea [ngModel]="draft()" (ngModelChange)="draft.set($event)" [ngModelOptions]="{standalone: true}"></textarea></label>
          <button class="text-control" type="button" [disabled]="!draft().trim()" (click)="confirmed.emit(draft()); draft.set('')">Usar transcripción</button>
        }
        <p class="ap3-feedback" role="status">{{ status() }}</p>
      </details>
    }`,
})
export class Dictation {
  readonly confirmed = output<string>();
  readonly android = isAndroid;
  readonly draft = signal('');
  readonly status = signal('');
  readonly busy = signal(false);
  locale = 'es-DO';
  offline = false;
  private visit = 0;

  constructor() { inject(DestroyRef).onDestroy(() => this.cancel()); }

  cancel() {
    this.visit++;
    this.draft.set('');
    if (this.android && this.busy() && this.offline) void platform.cancelDictation().catch(() => {});
    this.busy.set(false);
    this.status.set('');
  }

  async listen() {
    const visit = ++this.visit;
    this.busy.set(true);
    this.status.set(this.offline ? 'Escuchando. Describe el mantenimiento.' : 'Abriendo el reconocedor de Android…');
    try {
      const { text } = await platform.recognize({ locale: this.locale, offline: this.offline });
      if (visit !== this.visit) return;
      this.status.set('');
      if (!text) this.status.set('No se recibió transcripción. Puedes escribir el registro.');
      else this.draft.set(text);
    } catch (error) { if (visit === this.visit) this.status.set((error as Error).message || 'No se pudo reconocer la voz. Puedes escribir el registro.'); }
    finally { if (visit === this.visit) this.busy.set(false); }
  }
}
