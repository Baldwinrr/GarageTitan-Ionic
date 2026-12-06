import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { type PluginListenerHandle } from '@capacitor/core';
import { IonCard, IonIcon } from '@ionic/angular/standalone';
import { ConnectService, initialState } from '../connect.service';
import { connectIdentity, importCandidate, type SharedVehicle } from '../data/connect';
import { Frame } from '../frame';
import { GarageStore } from '../garage.store';

@Component({
  selector: 'gt-connect',
  imports: [DecimalPipe, Frame, IonCard, IonIcon, RouterLink],
  template: `
    <gt-frame returnPath="/garaje" returnLabel="Volver al garaje">
      <header class="page-heading"><p class="eyebrow">CONEXIÓN ENTRE DISPOSITIVOS</p><h1>GarageTitan Connect</h1></header>
      <ion-card class="hero catalog-hero">
        <div class="hero-copy">
          <p class="hero-title">{{ selected() ? 'Compartir ficha' : 'Recibir ficha' }}</p>
          <p class="hero-caption">Enlace local mediante Wi-Fi Direct.</p>
        </div>
        <div class="hero-art" aria-hidden="true"><ion-icon name="wifi-outline" /></div>
      </ion-card>

      @if (selected(); as vehicle) {
        <section class="panel connect-panel" aria-labelledby="selected-title">
          <h2 id="selected-title">Datos a compartir</h2>
          <p class="connect-record">{{ vehicle.name }} <span>{{ vehicle.km | number }} km</span></p>
          <p>El receptor verá el nombre y el kilometraje. Usa un nombre descriptivo sin datos personales ni placa.</p>
        </section>
      } @else if (sender()) {
        <p class="panel notice" role="status">La ficha seleccionada ya no está disponible.</p>
      } @else {
        <p class="connect-help">Prepara este equipo para recibir. En el otro Android, abre Mi garaje y elige Compartir ficha.</p>
      }

      @if (!connection.available || (loaded() && !state().supported)) {
        <section class="panel connect-panel" aria-labelledby="no-native">
          <h2 id="no-native">Wi-Fi Direct requiere un Android compatible</h2>
          <p>Abre la aplicación instalada en dos equipos Android con Wi-Fi Direct.</p>
        </section>
      } @else if (loaded() && !senderWithoutVehicle()) {
        @if (!state().wifi || !state().location) {
          <section class="panel connect-panel">
            <h2>{{ !state().wifi ? 'Wi-Fi desactivado' : 'Descubrimiento desactivado' }}</h2>
            <p>{{ !state().wifi ? 'Activa Wi-Fi en los ajustes de Android.' : 'Android requiere habilitar la ubicación del sistema para buscar equipos cercanos. Connect no guarda tu ubicación.' }}</p>
            <div class="form-actions">
              <button type="button" class="primary-control" (click)="settings()">Abrir ajustes</button>
              <button type="button" class="text-control" (click)="refresh()">Volver a comprobar</button>
            </div>
          </section>
        } @else if (!state().permission) {
          <section class="panel connect-panel" aria-labelledby="permissions-title">
            <h2 id="permissions-title">Permiso de conexión necesario</h2>
            <p>Concede el acceso que solicita Android para localizar el equipo y transmitir la ficha por la red directa.</p>
            <div class="form-actions">
              <button type="button" class="primary-control" [disabled]="busy()" (click)="access()">Conceder permiso</button>
              @if (localMessage()) {
                <button type="button" class="text-control" (click)="settings('app')">Ajustes de la aplicación</button>
              }
            </div>
          </section>
        } @else {
          <section class="panel connect-panel" aria-labelledby="link-title">
            <h2 id="link-title">Conexión directa</h2>
            @if (state().device && state().active && !sender()) {
              <p class="connect-detail">Nombre en Wi-Fi Direct <strong>{{ state().device }}</strong></p>
            }
            @if (state().partner && state().active) {
              <p class="connect-detail">Otro equipo <strong>{{ state().partner }}</strong></p>
            }
            <p class="connect-status" role="status" aria-live="polite">{{ state().message || 'Inicia una sesión cuando los dos equipos estén cerca.' }}</p>
            @if (state().phase === 'searching' || state().phase === 'found') {
              <ul class="connect-peers" aria-label="Equipos encontrados">
                @for (peer of state().peers; track peer.id) {
                  <li><button type="button" class="peer-control" [disabled]="busy()" (click)="pair(peer.id)">
                    <span>{{ peer.name }}</span><small>Seleccionar receptor</small>
                  </button></li>
                }
              </ul>
            }
            @if (state().offer && state().phase === 'incoming') {
              <div class="connect-offer">
                <h3>Vista previa de la ficha</h3>
                <p class="connect-record">{{ state().offer?.name }} <span>{{ state().offer?.km | number }} km</span></p>
                <p>La copia solo se guardará si confirmas la importación.</p>
              </div>
            }

            <div class="form-actions">
              @if (!state().active || state().phase === 'empty') {
                @if (state().phase === 'imported' && !sender()) {
                  <a class="primary-control connect-link" routerLink="/garaje">Ver mi garaje</a>
                }
                <button type="button" [class]="state().phase === 'imported' && !sender() ? 'text-control' : 'primary-control'"
                  [disabled]="busy()" (click)="start()">
                  {{ sender() ? 'Buscar dispositivos' : 'Preparar recepción' }}
                </button>
              }
              @if (state().phase === 'consent') {
                <button type="button" class="primary-control" [disabled]="busy()" (click)="accept()">Aceptar conexión</button>
              }
              @if (state().phase === 'connected' && sender()) {
                <button type="button" class="primary-control" [disabled]="busy()" (click)="send()">Confirmar envío</button>
              }
              @if (state().phase === 'incoming') {
                <button type="button" class="primary-control" [disabled]="busy()" (click)="decide(true)">Importar copia</button>
                <button type="button" class="text-control" [disabled]="busy()" (click)="decide(false)">Rechazar ficha</button>
              } @else if (state().active && state().phase !== 'resolving') {
                <button type="button" class="text-control" [disabled]="busy()" (click)="cancel()">Cancelar conexión</button>
              }
            </div>
          </section>
        }
      }
      @if (localMessage()) { <p class="panel notice" role="alert">{{ localMessage() }}</p> }
    </gt-frame>
  `,
})
export class ConnectPage {
  readonly connection = inject(ConnectService);
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(GarageStore);
  private listener?: PluginListenerHandle;
  private visit = 0;
  private outgoing?: SharedVehicle;
  readonly state = signal(initialState);
  readonly loaded = signal(false);
  readonly busy = signal(false);
  readonly localMessage = signal('');
  private readonly vehicleId = signal('');
  readonly sender = computed(() => Boolean(this.vehicleId()));
  readonly selected = computed(() => this.store.vehicles().find(row => row.id === this.vehicleId()));
  readonly senderWithoutVehicle = computed(() => this.sender() && !this.selected());

  ionViewWillEnter(): void {
    const visit = ++this.visit;
    this.vehicleId.set(this.route.snapshot.queryParamMap.get('vehiculo') ?? '');
    this.localMessage.set('');
    this.state.set(initialState);
    this.loaded.set(false);
    this.busy.set(false);
    this.outgoing = undefined;
    if (!this.connection.available) return;
    void this.listen(visit);
  }

  ionViewWillLeave(): void {
    ++this.visit;
    void this.listener?.remove();
    this.listener = undefined;
    if (this.connection.available && this.state().active) {
      void this.connection.link.cancel().catch(() => {});
    }
  }

  private async listen(visit: number): Promise<void> {
    try {
      const listener = await this.connection.link.addListener('state', state => {
        if (this.visit === visit) this.state.set(state);
      });
      if (this.visit !== visit) {
        await listener.remove();
        return;
      }
      this.listener = listener;
      await this.refresh();
    } catch {
      if (visit === this.visit) this.localMessage.set('No se pudo iniciar el servicio de conexión.');
    }
  }

  async refresh(): Promise<void> {
    await this.action(async () => this.update(await this.connection.link.status()));
  }

  async access(): Promise<void> {
    await this.action(async () => {
      const state = await this.connection.link.requestAccess();
      this.update(state);
      if (!state.permission) this.localMessage.set('Permiso no concedido. Puedes habilitarlo en los ajustes de la aplicación.');
    });
  }

  settings(section: 'app' | 'location' | 'wifi' = this.state().wifi ? 'location' : 'wifi'): void {
    void this.action(() => this.connection.link.openSettings({ section }));
  }

  start(): void {
    void this.action(async () => {
      const vehicle = this.selected();
      if (this.sender() && !vehicle) throw new Error('Elige una ficha guardada.');
      if (this.state().active) await this.connection.link.cancel();
      if (vehicle) {
        const stableId = connectIdentity(vehicle);
        const outgoing = { id: stableId ?? crypto.randomUUID(), name: vehicle.name, km: vehicle.km };
        importCandidate(outgoing, []);
        if (!stableId) {
          // Existing catalog and migrated records can have non-UUID local keys.
          await this.store.save(this.store.vehicles().map(row =>
            row.id === vehicle.id ? { ...row, connectId: outgoing.id } : row));
        }
        this.outgoing = outgoing;
        await this.connection.link.discover();
      } else await this.connection.link.prepare();
    });
  }

  pair(peerId: string): void { void this.action(() => this.connection.link.pair({ peerId })); }
  accept(): void { void this.action(() => this.connection.link.accept()); }
  cancel(): void { void this.action(() => this.connection.link.cancel()); }

  send(): void {
    void this.action(async () => {
      if (!this.outgoing) throw new Error('La ficha ya no está disponible.');
      await this.connection.link.send(this.outgoing);
    });
  }

  decide(importVehicle: boolean): void {
    void this.action(async () => {
      const offer = this.state().offer;
      if (!offer || this.state().phase !== 'incoming') return;
      if (!importVehicle) {
        await this.connection.link.decide({ id: offer.id, outcome: 'rejected' });
        return;
      }
      if (!await this.store.reload()) throw new Error('No se pudo leer el garaje. La ficha no se importó.');
      const current = this.store.vehicles();
      const vehicle = importCandidate(offer, current);
      if (vehicle) await this.store.save([...current, vehicle]);
      try {
        await this.connection.link.decide({ id: offer.id, outcome: vehicle ? 'imported' : 'duplicate' });
      } catch (error) {
        if (vehicle) throw new Error('La copia quedó guardada. El otro equipo no recibió confirmación.');
        throw error;
      }
    });
  }

  private update(state: typeof initialState): void {
    this.state.set(state);
    this.loaded.set(true);
  }

  private async action(run: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    const visit = this.visit;
    this.busy.set(true);
    this.localMessage.set('');
    try { await run(); }
    catch (error) {
      if (visit === this.visit) this.localMessage.set(error instanceof Error ? error.message : 'No se pudo completar la operación.');
    } finally {
      if (visit === this.visit) this.busy.set(false);
    }
  }
}
