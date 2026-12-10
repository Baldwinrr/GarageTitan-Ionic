import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { NetworkService } from '../ap4/network.service';
import { ConnectService } from '../connect.service';
import { type Coordinate, validCoordinate, validRadius } from './geofence';
import { LocationMap } from './map.component';
import { LocationSession } from './location.service';
import { MotionSession } from './motion.service';

type Section = 'position' | 'tracking' | 'zone' | 'motion';

@Component({
  imports: [Frame, IonIcon, DecimalPipe, DatePipe, LocationMap],
  providers: [LocationSession, MotionSession],
  templateUrl: './location-page.html',
  styleUrl: './location-page.css',
})
export class LocationPage {
  protected readonly gps = inject(LocationSession);
  protected readonly motion = inject(MotionSession);
  protected readonly settings = inject(ConnectService);
  protected readonly section = signal<Section>('position');
  protected readonly picking = signal(false);
  protected readonly centerDraft = signal<Coordinate | null>(null);
  protected readonly radiusDraft = signal('150');
  protected readonly zoneError = signal('');
  protected readonly actionError = signal('');
  protected readonly sections: { id: Section; label: string }[] = [
    { id: 'position', label: 'Ubicación' }, { id: 'tracking', label: 'Rastreo' },
    { id: 'zone', label: 'Zonas' }, { id: 'motion', label: 'Sensores' },
  ];
  private readonly network = inject(NetworkService);
  private visible = true;

  constructor() {
    const timer = setInterval(() => {
      if (this.visible && (this.gps.sample() || this.gps.tracking() === 'active')) this.gps.now.set(Date.now());
    }, 1_000);
    inject(DestroyRef).onDestroy(() => { clearInterval(timer); this.suspend(); });
    effect(() => {
      if (!this.network.active()) this.suspend();
      else if (this.visible) void this.gps.recheckAccess();
    });
  }

  ionViewWillEnter(): void {
    this.visible = true;
    this.gps.now.set(Date.now());
    void this.gps.recheckAccess();
  }

  ionViewWillLeave(): void { this.visible = false; this.suspend(); }

  private suspend(): void { this.gps.suspend(); this.motion.stop(); }

  protected select(section: Section): void {
    if (section !== 'motion') this.motion.stop();
    if (section !== 'zone') this.picking.set(false);
    this.section.set(section);
  }

  protected async recovery(): Promise<void> {
    const action = this.gps.issue()?.recovery;
    this.actionError.set('');
    if (!this.settings.available || action === 'permission' || action === 'retry') {
      await this.gps.locate();
      return;
    }
    try {
      await this.settings.link.openSettings({ section: action === 'location-settings' ? 'location' : 'app' });
    } catch {
      this.actionError.set('Abre Ajustes en el dispositivo y revisa el acceso a la ubicación de GarageTitan.');
    }
  }

  protected setCenter(center: Coordinate): void {
    if (!validCoordinate(center)) return;
    this.centerDraft.set(center);
    this.picking.set(false);
    this.zoneError.set('');
  }

  protected saveZone(event: Event): void {
    event.preventDefault();
    const center = this.centerDraft();
    const radius = Number(this.radiusDraft());
    if (!center || !validRadius(radius)) {
      this.zoneError.set('Selecciona un centro y un radio entre 1 y 100,000 m.');
      return;
    }
    this.gps.setZone({ center, radius });
    this.zoneError.set('');
  }

  protected elapsed(): string {
    const end = this.gps.stopped() || this.gps.now();
    const seconds = this.gps.started() ? Math.floor(Math.max(0, end - this.gps.started()) / 1000) : 0;
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }
}
