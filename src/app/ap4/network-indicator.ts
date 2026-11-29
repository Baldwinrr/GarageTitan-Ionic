import { Component, inject, input } from '@angular/core';
import { WorkspaceStore } from '../workspace/store';
import { NetworkService } from './network.service';
import { SyncService } from './sync.service';

@Component({
  selector: 'gt-network-indicator',
  template: `
    @if (!details()) {
      <span class="ap4-network" aria-live="polite" [class.online]="network.connected() === true" [class.offline]="network.connected() === false">
        <span aria-hidden="true"></span>
        {{ network.connected() === true ? 'En línea' : network.connected() === false ? 'Sin conexión' : 'Comprobando red' }}
      </span>
    } @else if (workspace.lab().enabled || network.connected() === false) {
      <div class="ap4-strip" aria-live="polite" aria-atomic="true">
      @if (workspace.lab().enabled) {
        <span>{{ sync.pending() }} {{ sync.pending() === 1 ? 'pendiente' : 'pendientes' }}</span>
        @if (sync.state() === 'sending') { <span>Sincronizando…</span> }
        @if (sync.state() === 'retry') { <span>Receptor no disponible. Reintentando.</span> }
        @if (sync.state() === 'blocked') { <span>Receptor rechazó un alta. Se conservó en la cola.</span> }
        @if (network.connected() && sync.state() === 'idle' && !sync.pending() && workspace.lab().lastReceipt && sync.destination() === 'available') {
          <span class="ap4-success">Sincronización confirmada</span>
        }
      }
      @if (network.connected() === false) {
        <span class="ap4-offline-message">
          {{ workspace.lab().enabled ? 'Estás sin conexión. Tus datos se guardarán localmente y se sincronizarán cuando recuperes la conexión' : 'Estás sin conexión. Tus datos se guardarán localmente.' }}
        </span>
      }
      </div>
    }`,
})
export class NetworkIndicator {
  readonly details = input(false);
  readonly network = inject(NetworkService);
  readonly workspace = inject(WorkspaceStore);
  readonly sync = inject(SyncService);
}
