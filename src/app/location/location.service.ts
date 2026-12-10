import { computed, Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Geolocation, type PermissionStatus, type Position, type PositionOptions } from '@capacitor/geolocation';
import { evaluateZone, routeStep, sampleFrom, type LocationSample, type Zone } from './geofence';
import { locationIssue, permissionIssue, type LocationIssue } from './location-error';

type Permission = 'precise' | 'approximate' | 'browser';
const routeLimit = 1_000;
const freshnessMs = 60_000;

@Injectable()
export class LocationSession {
  readonly sample = signal<LocationSample | null>(null);
  readonly permission = signal<Permission | null>(null);
  readonly issue = signal<LocationIssue | null>(null);
  readonly loading = signal(false);
  readonly tracking = signal<'idle' | 'starting' | 'active' | 'stopping'>('idle');
  readonly points = signal<LocationSample[]>([]);
  readonly distance = signal(0);
  readonly samples = signal(0);
  readonly started = signal(0);
  readonly stopped = signal(0);
  readonly zone = signal<Zone | null>(null);
  readonly transition = signal('');
  readonly now = signal(Date.now());
  readonly fresh = computed(() => {
    const sample = this.sample();
    return !!sample && !this.issue() && this.now() - sample.timestamp <= freshnessMs;
  });
  readonly zoneState = computed(() => {
    const sample = this.sample(), zone = this.zone();
    return sample && zone && this.fresh() ? evaluateZone(sample, zone) : null;
  });
  private positionEpoch = 0;
  private watchEpoch = 0;
  private watchId: string | null = null;
  private closingWatch: Promise<void> | null = null;
  private previousSide: boolean | null = null;

  private access(status: PermissionStatus): Permission | null {
    return status.location === 'granted' ? 'precise' : status.coarseLocation === 'granted' ? 'approximate' : null;
  }

  private async authorize(): Promise<Permission | null> {
    if (!Capacitor.isNativePlatform()) return 'browser';
    let status = await Geolocation.checkPermissions();
    if (!this.access(status) && status.location !== 'denied' && status.coarseLocation !== 'denied') {
      status = await Geolocation.requestPermissions({ permissions: ['location'] });
    }
    const access = this.access(status);
    if (!access) this.issue.set(permissionIssue(status.location === 'denied' && status.coarseLocation === 'denied'));
    return access;
  }

  private options(permission: Permission): PositionOptions {
    return { enableHighAccuracy: permission !== 'approximate', timeout: 15_000, maximumAge: 0,
      interval: 2_000, minimumUpdateInterval: 1_000, enableLocationFallback: true };
  }

  private update(position: Position): LocationSample | null {
    const sample = sampleFrom(position);
    if (!sample || sample.timestamp < (this.sample()?.timestamp ?? 0)) return null;
    this.sample.set(sample);
    this.issue.set(null);
    this.now.set(Date.now());
    return sample;
  }

  async locate(): Promise<void> {
    if (this.loading() || this.tracking() !== 'idle') return;
    const epoch = ++this.positionEpoch;
    this.loading.set(true);
    this.issue.set(null);
    try {
      const permission = await this.authorize();
      if (!permission || epoch !== this.positionEpoch) return;
      this.permission.set(permission);
      const position = await Geolocation.getCurrentPosition(this.options(permission));
      if (epoch === this.positionEpoch && !this.update(position)) this.issue.set(locationIssue(null));
    } catch (error) {
      if (epoch === this.positionEpoch) this.issue.set(locationIssue(error));
    } finally {
      if (epoch === this.positionEpoch) this.loading.set(false);
    }
  }

  async recheckAccess(): Promise<void> {
    if (!Capacitor.isNativePlatform() || !this.permission()) return;
    try {
      const access = this.access(await Geolocation.checkPermissions());
      this.permission.set(access);
      if (!access) {
        this.issue.set(permissionIssue(true));
        await this.stop();
      }
    } catch (error) {
      this.issue.set(locationIssue(error));
      await this.stop();
    }
  }

  async start(): Promise<void> {
    if (this.tracking() !== 'idle' || this.loading()) return;
    const epoch = ++this.watchEpoch;
    this.tracking.set('starting');
    this.issue.set(null);
    const live = () => epoch === this.watchEpoch;
    try {
      const permission = await this.authorize();
      if (!permission || !live()) return;
      this.permission.set(permission);
      this.points.set([]);
      this.distance.set(0);
      this.samples.set(0);
      this.previousSide = null;
      this.transition.set('');
      this.stopped.set(0);
      this.started.set(Date.now());
      const pending = Geolocation.watchPosition(this.options(permission), (position, error) => {
        if (!live()) return;
        if (error) {
          const issue = locationIssue(error);
          this.issue.set(issue);
          // El observador del navegador puede recuperarse de errores transitorios.
          if (permission !== 'browser' || issue.recovery !== 'retry') void this.stop();
          return;
        }
        if (!position) return;
        const sample = this.update(position);
        if (!sample) return;
        this.samples.update(count => count + 1);
        const step = routeStep(this.points().at(-1), sample);
        if (step !== null) {
          this.distance.update(total => total + step);
          this.points.update(points => [...points.slice(1 - routeLimit), sample]);
        }
        const state = this.zoneState();
        if (!state || state.uncertain) return;
        if (this.previousSide !== null && this.previousSide !== state.inside) {
          this.transition.set(state.inside ? 'Entrada en la zona' : 'Salida de la zona');
        }
        this.previousSide = state.inside;
      });
      // also clear an ID returned after Stop, route leave or backgrounding
      this.closingWatch = pending.then(async id => {
        if (!live()) await Geolocation.clearWatch({ id });
        else this.watchId = id;
      });
      await this.closingWatch;
      if (live() && this.watchId) this.tracking.set('active');
    } catch (error) {
      if (live()) this.issue.set(locationIssue(error));
    } finally {
      if (live() && !this.watchId) this.tracking.set('idle');
    }
  }

  async stop(): Promise<void> {
    if (this.tracking() === 'idle' || this.tracking() === 'stopping') return;
    ++this.watchEpoch;
    this.tracking.set('stopping');
    this.stopped.set(Date.now());
    try {
      if (this.closingWatch) await this.closingWatch;
      if (this.watchId) await Geolocation.clearWatch({ id: this.watchId });
    } catch (error) {
      this.issue.set(locationIssue(error));
    } finally {
      this.watchId = null;
      this.closingWatch = null;
      this.tracking.set('idle');
    }
  }

  setZone(zone: Zone): void {
    this.zone.set(zone);
    this.transition.set('');
    this.previousSide = null;
  }

  suspend(): void {
    ++this.positionEpoch;
    this.loading.set(false);
    void this.stop();
  }
}
