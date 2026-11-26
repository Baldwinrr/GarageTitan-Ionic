import { Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { type PluginListenerHandle } from '@capacitor/core';
import type { ServiceEntry } from '../ap3/records';
import { isAndroid, platform } from './platform';

@Component({
  selector: 'gt-history-tilt',
  template: `
    @if (entries().length) {
      <details class="panel workspace-details" (toggle)="visibility($event)">
        <summary>Explorar historial con inclinación</summary>
        @if (current(); as row) {
          <p aria-live="polite"><strong>{{ row.title }}</strong> · {{ row.date }} · {{ position() + 1 }} de {{ entries().length }}</p>
        }
        <div class="form-actions">
          <button class="text-control" type="button" (click)="move(-1)" [disabled]="position() === 0">Anterior</button>
          <button class="text-control" type="button" (click)="move(1)" [disabled]="position() >= entries().length - 1">Siguiente</button>
          <button class="text-control" type="button" (click)="open()">Abrir seleccionado</button>
          @if (android) { <button class="text-control" type="button" (click)="start()" [disabled]="active()">Activar sensor</button> }
          @if (active()) {
            <button class="text-control" type="button" (click)="calibrate()">Calibrar posición</button>
            <button class="text-control" type="button" (click)="stop()">Desactivar sensor</button>
          }
        </div>
        <p class="ap3-feedback" role="status">{{ status() }}</p>
      </details>
    }`,
})
export class HistoryTilt {
  readonly entries = input.required<readonly ServiceEntry[]>();
  readonly opened = output<ServiceEntry>();
  readonly selected = signal(0);
  readonly position = computed(() => Math.max(0, Math.min(this.selected(), this.entries().length - 1)));
  readonly current = computed(() => this.entries()[this.position()]);
  readonly active = signal(false);
  readonly status = signal('');
  readonly android = isAndroid;
  private listener?: PluginListenerHandle;
  private visit = 0;
  private currentReading = 0;
  private baseline = 0;
  private armed = true;

  constructor() { inject(DestroyRef).onDestroy(() => { void this.stop(); }); }

  visibility(event: Event) {
    if (!(event.target as HTMLDetailsElement).open) void this.stop();
  }

  move(direction: number) {
    const next = this.position() + direction;
    if (next < 0 || next >= this.entries().length) return;
    this.selected.set(next);
    if (isAndroid) void platform.haptic().catch(() => {});
  }

  open() { const row = this.current(); if (row) this.opened.emit(row); }

  async start() {
    const visit = ++this.visit;
    this.status.set('Iniciando acelerómetro…');
    try {
      if (!(await platform.sensors()).accelerometer) throw new Error('Este dispositivo no tiene acelerómetro. Usa Anterior y Siguiente.');
      if (visit !== this.visit) return;
      this.listener = await platform.addListener('acceleration', event => {
        if (visit !== this.visit) return;
        const value = matchMedia('(orientation: landscape)').matches ? event.y : event.x;
        this.currentReading = this.currentReading * 0.75 + value * 0.25;
        const delta = this.currentReading - this.baseline;
        if (Math.abs(delta) <= 1) this.armed = true;
        if (this.armed && Math.abs(delta) >= 2.5) { this.armed = false; this.move(delta > 0 ? 1 : -1); }
      });
      await platform.startMotion();
      if (visit !== this.visit) { await this.stop(); return; }
      this.active.set(true);
      this.status.set('Mantén el teléfono cómodo, calibra y luego inclínalo a izquierda o derecha.');
    } catch (error) {
      await this.stop();
      this.status.set((error as Error).message || 'Acelerómetro no disponible.');
    }
  }

  calibrate() {
    this.baseline = this.currentReading;
    this.armed = true;
    this.status.set('Posición neutral guardada para este recorrido.');
  }

  async stop() {
    this.visit++;
    const listener = this.listener;
    this.listener = undefined;
    this.active.set(false);
    if (listener) {
      this.status.set('Acelerómetro desactivado.');
      await Promise.allSettled([listener.remove(), platform.stopMotion()]);
    }
  }
}
