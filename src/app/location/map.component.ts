import { AfterViewInit, Component, DestroyRef, ElementRef, effect, inject, input, output, signal, viewChild } from '@angular/core';
import * as L from 'leaflet';
import { NetworkService } from '../ap4/network.service';
import { type Coordinate, type LocationSample, type Zone } from './geofence';

@Component({
  selector: 'gt-location-map',
  template: `
    <section class="map-panel panel" aria-label="Mapa de ubicación">
      <header>
        <h2>Mapa</h2>
        <button type="button" class="text-control" [disabled]="!position()" (click)="center()">Centrar mapa</button>
      </header>
      @if (picking()) { <p class="map-notice">Toca un punto del mapa para fijar el centro de la zona.</p> }
      <div #surface class="map-surface" aria-label="Mapa interactivo de OpenStreetMap"></div>
      @if (tileError() || network.connected() === false) {
        <p class="map-notice" role="status">
          {{ network.connected() === false ? 'Mapa sin conexión.' : 'No se pudo cargar parte del mapa.' }}
          <button type="button" class="text-control" (click)="reload()">Reintentar mapa</button>
        </p>
      }
    </section>
  `,
  styleUrl: './map.component.css',
})
export class LocationMap implements AfterViewInit {
  readonly position = input<LocationSample | null>(null);
  readonly route = input<Coordinate[]>([]);
  readonly zone = input<Zone | null>(null);
  readonly picking = input(false);
  readonly picked = output<Coordinate>();
  readonly tileError = signal(false);
  readonly surface = viewChild.required<ElementRef<HTMLDivElement>>('surface');
  readonly network = inject(NetworkService);
  private readonly destroy = inject(DestroyRef);
  private readonly ready = signal(false);
  private map?: L.Map;
  private tileLayer?: L.TileLayer;
  private marker?: L.Marker;
  private accuracy?: L.Circle;
  private zoneCircle?: L.Circle;
  private path?: L.Polyline;
  private centered = false;

  constructor() {
    effect(() => {
      const position = this.position(), zone = this.zone(), route = this.route();
      if (!this.ready() || !this.map) return;
      this.showPosition(position);
      if (zone) {
        const center = this.latLng(zone.center);
        this.zoneCircle ??= L.circle(center, { color: '#a46221', fillOpacity: .14, dashArray: '5 5', interactive: false }).addTo(this.map);
        this.zoneCircle.setLatLng(center).setRadius(zone.radius);
      } else {
        this.zoneCircle?.remove();
        this.zoneCircle = undefined;
      }
      this.path?.setLatLngs(route.map(point => this.latLng(point)));
    });
  }

  ngAfterViewInit(): void {
    const surface = this.surface().nativeElement;
    const map = L.map(surface, { zoomControl: false, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).fitWorld();
    this.map = map;
    map.attributionControl.setPrefix(false);
    L.control.zoom({ zoomInTitle: 'Acercar mapa', zoomOutTitle: 'Alejar mapa' }).addTo(map);
    this.tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
      referrerPolicy: 'strict-origin-when-cross-origin',
    }).on('loading', () => this.tileError.set(false)).on('tileerror', () => this.tileError.set(true)).addTo(map);
    this.path = L.polyline([], { color: '#0c6f62', weight: 4, interactive: false }).addTo(map);
    map.on('click', (event: L.LeafletMouseEvent) => {
      if (this.picking()) this.picked.emit({ latitude: event.latlng.lat, longitude: ((event.latlng.lng + 180) % 360 + 360) % 360 - 180 });
    });
    const size = new ResizeObserver(() => map.invalidateSize({ pan: false, debounceMoveend: true }));
    size.observe(surface);
    this.destroy.onDestroy(() => { size.disconnect(); map.remove(); });
    this.ready.set(true);
  }

  private latLng(point: Coordinate): L.LatLngTuple { return [point.latitude, point.longitude]; }

  private showPosition(position: LocationSample | null): void {
    if (!this.map) return;
    if (!position) {
      this.marker?.remove();
      this.accuracy?.remove();
      this.marker = undefined;
      this.accuracy = undefined;
      return;
    }
    const center = this.latLng(position);
    this.marker ??= L.marker(center, {
      icon: L.divIcon({ className: 'gt-location-pin', iconSize: [18, 18], iconAnchor: [9, 9] }),
      title: 'Posición del dispositivo', alt: 'Posición del dispositivo',
    }).addTo(this.map);
    this.marker.setLatLng(center);
    this.accuracy ??= L.circle(center, { color: '#007c78', fillOpacity: .13, weight: 2, interactive: false }).addTo(this.map);
    this.accuracy.setLatLng(center).setRadius(position.accuracy);
    if (!this.centered) this.center();
  }

  center(): void {
    const current = this.position();
    if (!this.map || !current) return;
    this.centered = true;
    this.map.setView(this.latLng(current), current.accuracy > 300 ? 13 : 16, { animate: false });
  }

  reload(): void { this.tileError.set(false); this.tileLayer?.redraw(); }
}
