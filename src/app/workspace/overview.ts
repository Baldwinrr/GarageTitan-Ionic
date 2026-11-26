import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonCard, IonIcon } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { money, totals, consumption, costPerDistance, expenseSummary, recordsByVehicle, today } from './rules';
import { upcoming } from './due-alerts';
import { WorkspaceStore } from './store';

@Component({
  selector: 'gt-overview',
  imports: [Frame, IonCard, IonIcon, RouterLink, FormsModule],
  template: `
    <gt-frame>
      <header class="page-heading"><h1>Inicio</h1></header>
      @if (store.unavailable()) { <p class="panel notice" role="alert">El almacenamiento local no está disponible. Tus datos se conservaron.</p> }
      @else if (selected(); as vehicle) {
        <ion-card class="hero workspace-hero">
          @if (image()) { <img class="workspace-hero-photo" [src]="image()" alt="" /> }
          <div class="hero-copy">
            <p class="eyebrow">VEHÍCULO PRINCIPAL</p><h2>{{ vehicle.name }}</h2>
            <p>{{ vehicle.km.toLocaleString('es-DO') }} km · {{ vehicle.fuel ?? 'Combustible sin indicar' }}</p>
            <a class="workspace-hero-link" routerLink="/garaje">Abrir Mi garaje</a>
          </div>
        </ion-card>
        <div class="workspace-filters">
          <label>Seleccionar vehículo principal <select aria-label="Seleccionar vehículo principal" [ngModel]="vehicle.id" (ngModelChange)="select($event)">
            @for (item of active(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
          </select></label>
        </div>
        <p class="ap3-feedback" role="status">{{ status() }}</p>
        <div class="workspace-grid workspace-metrics">
          <ion-card class="panel workspace-card"><p>Gastos del mes</p><strong>{{ money(monthly()) }}</strong><a routerLink="/gastos">Ver gastos y consumo</a></ion-card>
          <ion-card class="panel workspace-card"><p>Servicios registrados</p><strong>{{ services() }}</strong>
            <a routerLink="/servicios" [queryParams]="{ vehiculo: vehicle.id }">Abrir historial</a></ion-card>
          <ion-card class="panel workspace-card"><p>Próximos o vencidos</p><strong>{{ alerts().length }}</strong><a routerLink="/planes">Ver planes</a></ion-card>
        </div>
        <h2>Atención próxima</h2>
        @if (!alerts().length) { <p class="panel notice">No hay vencimientos próximos para tus vehículos activos.</p> }
        @for (alert of alerts().slice(0, 8); track alert.route + alert.id) {
          <a class="secondary-link panel" [routerLink]="alert.route" [queryParams]="{ vehiculo: alert.vehicleId }">
            <span class="row-icon"><ion-icon name="calendar-outline" aria-hidden="true" /></span>
            <span><strong>{{ alert.label }} · {{ alert.status }}</strong><small>{{ alert.vehicle }} {{ alert.date ? ' · ' + alert.date : '' }} {{ alert.km === undefined ? '' : ' · ' + alert.km + ' km' }}</small></span>
          </a>
        }
      } @else {
        <ion-card class="hero workspace-hero"><div class="hero-copy"><h2>Gestiona tu garaje</h2>
          <p>Añade un vehículo para registrar sus gastos, mantenimientos y documentos.</p><a class="workspace-hero-link" routerLink="/garaje">Añadir vehículo</a>
        </div></ion-card>
      }
      <h2>Accesos rápidos</h2>
      <div class="workspace-grid workspace-shortcuts">
        @for (link of shortcuts; track link.url) {
          <a class="panel secondary-link" [routerLink]="link.url"><span class="row-icon"><ion-icon [name]="link.icon" aria-hidden="true" /></span><strong>{{ link.name }}</strong></a>
        }
      </div>
    </gt-frame>`,
})
export class Overview {
  readonly store = inject(WorkspaceStore);
  readonly status = signal('');
  readonly active = computed(() => this.store.data().vehicles.filter(row => !row.archived));
  readonly selected = computed(() => this.active().find(row => row.id === this.store.data().primary) ?? this.active()[0]);
  readonly image = computed(() => this.store.data().photos.find(photo => photo.id === this.selected()?.photoId)?.image);
  readonly alerts = computed(() => upcoming(this.store.data()).filter(row => row.status !== 'Al día'));
  readonly services = computed(() => this.store.data().services.filter(row => row.vehicleId === this.selected()?.id).length);
  readonly monthly = computed(() => totals(this.store.data().services, this.store.data().fuel, this.selected()?.id, today().slice(0, 7)).total);
  readonly shortcuts = [
    { url: '/servicios', name: 'Registrar mantenimiento', icon: 'construct-outline' },
    { url: '/combustible', name: 'Registrar combustible', icon: 'speedometer-outline' },
    { url: '/documentos', name: 'Ver documentos', icon: 'document-text-outline' },
    { url: '/galeria', name: 'Abrir galería', icon: 'images-outline' },
  ];
  readonly money = money;

  async select(primary: string) {
    try {
      await this.store.update(data => ({ ...data, primary }));
      this.status.set('Vehículo principal guardado.');
    } catch (error) { this.status.set((error as Error).message); }
  }
}

@Component({
  selector: 'gt-expenses',
  imports: [Frame, IonCard, FormsModule, RouterLink],
  template: `
    <gt-frame returnPath="/inicio" returnLabel="Volver al inicio">
      <header class="page-heading"><h1>Gastos y consumo</h1></header>
      <div class="workspace-filters">
        <label>Vehículo <select aria-label="Vehículo" [ngModel]="vehicle()" (ngModelChange)="vehicle.set($event)">
          <option value="">Todos</option>
          @for (item of store.data().vehicles; track item.id) { <option [value]="item.id">{{ item.name }}</option> }
        </select></label>
        <label>Período <select aria-label="Período" [ngModel]="range()" (ngModelChange)="range.set($event)">
          <option value="month">Mes seleccionado</option><option value="year">Año seleccionado</option><option value="all">Todo el historial</option>
        </select></label>
        <label>{{ range() === 'all' ? 'Año del gráfico (elige un mes)' : 'Mes de referencia' }}
          <input type="month" [ngModel]="month()" (ngModelChange)="$event && month.set($event)" /></label>
      </div>
      <div class="workspace-grid workspace-metrics">
        <ion-card class="panel workspace-card"><p>Total</p><strong>{{ money(totals().total) }}</strong></ion-card>
        <ion-card class="panel workspace-card"><p>Mantenimiento</p><strong>{{ money(totals().workshop) }}</strong></ion-card>
        <ion-card class="panel workspace-card"><p>Combustible</p><strong>{{ money(totals().refueling) }}</strong></ion-card>
      </div>
      @if (totals().total) {
        <h2>Distribución de gastos</h2>
        <div class="workspace-bar" role="img" [attr.aria-label]="'Mantenimiento ' + share() + ' por ciento; combustible ' + (100 - share()) + ' por ciento'">
          <span [style.width.%]="share()"></span>
        </div>
        <p>Mantenimiento {{ share() }} % · Combustible {{ 100 - share() }} %</p>
      } @else { <p class="panel notice">Este período no tiene gastos registrados.</p> }
      <h2>Gastos por mes · {{ chartYear() }}</h2>
      <ion-card class="panel workspace-card">
        @for (month of monthly(); track month.name) {
          <div class="workspace-chart-row">
            <span>{{ month.name }}</span>
            <div class="workspace-chart-track" aria-hidden="true"><span [style.width.%]="month.share"></span></div>
            <span>{{ money(month.total) }}</span>
          </div>
        }
      </ion-card>
      <h2>Por categoría del período</h2>
      <ion-card class="panel workspace-card">
        @for (group of periodSummary().groups; track group[0]) {
          <div class="workspace-category-row"><span>{{ group[0] }}</span><strong>{{ money(group[1]) }}</strong></div>
        } @empty { <p>No hay gastos por categoría para este período.</p> }
      </ion-card>
      <h2>Rendimiento por vehículo</h2>
      @for (item of rates(); track item.id) {
        <ion-card class="panel workspace-card">
          <h3>{{ item.name }}</h3><p>{{ item.rate }}</p>
          @if (item.aligned; as aligned) {
            <p>{{ aligned.km }} km entre lecturas · {{ money(aligned.centsPerKm) }}/km de {{ aligned.from }} a {{ aligned.until }}</p>
          }
        </ion-card>
      } @empty { <p class="panel notice">Registra dos cargas de tanque lleno para estimar el consumo.</p> }
      <a class="text-control" routerLink="/combustible">Abrir combustible</a>
    </gt-frame>`,
})
export class Expenses {
  readonly store = inject(WorkspaceStore);
  readonly vehicle = signal('');
  readonly month = signal(today().slice(0, 7));
  readonly range = signal('month');
  readonly money = money;
  readonly period = computed(() => this.range() === 'all' ? '' : this.month().slice(0, this.range() === 'year' ? 4 : 7));
  readonly totals = computed(() => totals(this.store.data().services, this.store.data().fuel, this.vehicle(), this.period()));
  readonly share = computed(() => Math.round(100 * this.totals().workshop / Math.max(1, this.totals().total)));
  readonly chartYear = computed(() => this.month().slice(0, 4) || today().slice(0, 4));
  readonly summary = computed(() => expenseSummary(this.store.data().services, this.store.data().fuel, this.vehicle(), this.chartYear()));
  readonly periodSummary = computed(() => expenseSummary(this.store.data().services, this.store.data().fuel, this.vehicle(), this.period()));
  readonly monthly = computed(() => {
    const values = this.summary().monthTotals;
    const maximum = Math.max(1, ...values);
    const formatter = new Intl.DateTimeFormat('es-DO', { month: 'short', timeZone: 'UTC' });
    return values.map((total, index) => ({ total, share: 100 * total / maximum, name: formatter.format(new Date(Date.UTC(2024, index, 1))) }));
  });
  readonly rates = computed(() => {
    const { vehicles, services, fuel } = this.store.data();
    const period = this.period();
    const servicesByVehicle = recordsByVehicle(services, period);
    const fuelByVehicle = recordsByVehicle(fuel, period);
    return vehicles.filter(row => !this.vehicle() || this.vehicle() === row.id).map(row => {
      const refills = fuelByVehicle.get(row.id) ?? [];
      const rate = consumption(refills);
      const aligned = costPerDistance(servicesByVehicle.get(row.id) ?? [], refills, row.id, '');
      return { id: row.id, name: row.name, aligned,
        rate: rate ? `${rate.rate.toFixed(2)} L/100 km · ${rate.distance} km · ${rate.intervals} intervalos completos` :
          'Sin intervalos completos del mismo combustible en este período.' };
    });
  });
}
