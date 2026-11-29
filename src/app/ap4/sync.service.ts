import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { WorkspaceStore } from '../workspace/store';
import { NetworkService } from './network.service';
import { labHeader, labPort, type LabRegistration, parseReceipt } from './protocol';

const labUrl = `http://127.0.0.1:${labPort}`;
const headers = { 'content-type': 'application/json', [labHeader]: '1' };
class ReceiverError extends Error {
  constructor(readonly status: number) { super('El receptor rechazó el alta.'); }
}

async function request(path: string, entry?: LabRegistration): Promise<unknown> {
  const url = `${labUrl}${path}`;
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.request({ url, method: entry ? 'POST' : 'GET', headers,
      data: entry, connectTimeout: 3000, readTimeout: 4000, responseType: 'json', disableRedirects: true });
    if (response.status < 200 || response.status >= 300) throw new ReceiverError(response.status);
    return response.data;
  }
  const response = await fetch(url, { method: entry ? 'POST' : 'GET', headers, body: entry ? JSON.stringify(entry) : undefined,
    signal: AbortSignal.timeout(4000), redirect: 'error' });
  if (!response.ok) throw new ReceiverError(response.status);
  return response.json();
}

@Injectable({ providedIn: 'root' })
export class SyncService {
  private readonly network = inject(NetworkService);
  private readonly store = inject(WorkspaceStore);
  private readonly activity = signal<'idle' | 'sending' | 'retry' | 'blocked'>('idle');
  private readonly receiver = signal<'unknown' | 'available' | 'unavailable'>('unknown');
  readonly state = this.activity.asReadonly();
  readonly destination = this.receiver.asReadonly();
  readonly pending = computed(() => this.store.lab().pending.length);
  private timer?: ReturnType<typeof setTimeout>;
  private running = false;
  private failures = 0;
  private disposed = false;

  constructor() {
    effect(() => {
      const enabled = this.store.lab().enabled && !this.store.unavailable() && this.network.active() && this.network.connected() === true;
      const pending = this.pending();
      untracked(() => {
        clearTimeout(this.timer);
        if (!enabled) {
          this.receiver.set('unknown');
          this.activity.set('idle');
          this.failures = 0;
        } else if (this.activity() !== 'blocked') {
          this.schedule(pending ? 0 : 150);
        }
      });
    });
    inject(DestroyRef).onDestroy(() => { this.disposed = true; clearTimeout(this.timer); });
  }

  retry() {
    this.failures = 0;
    this.activity.set('idle');
    this.schedule(0);
  }

  private schedule(delay: number) {
    clearTimeout(this.timer);
    if (!this.running && !this.disposed) this.timer = setTimeout(() => void this.flush(), delay);
  }

  private ready() {
    return !this.disposed && !this.store.unavailable() && this.store.lab().enabled &&
      this.network.active() && this.network.connected() === true;
  }

  private async flush() {
    if (this.running || !this.ready()) return;
    this.running = true;
    let delay: number | undefined;
    try {
      if (!this.store.lab().pending.length) {
        const health = await request('/health');
        if (!health || typeof health !== 'object' || !('ready' in health) || health.ready !== true) throw new Error('Receptor inválido.');
        this.receiver.set('available');
      }
      while (this.ready()) {
        const entry = this.store.lab().pending[0];
        if (!entry) break;
        this.activity.set('sending');
        const receipt = parseReceipt(await request('/registrations', entry), entry);
        this.receiver.set('available');
        // La cola se reduce únicamente después del acuse de una escritura persistida.
        await this.store.acknowledge(receipt);
      }
      this.failures = 0;
      this.activity.set('idle');
    } catch (error) {
      if (!this.ready()) {
        this.activity.set('idle');
      } else if (error instanceof ReceiverError && error.status >= 400 && error.status < 500 &&
        error.status !== 408 && error.status !== 429) {
        this.receiver.set('available');
        this.activity.set('blocked');
      } else {
        this.receiver.set('unavailable');
        this.activity.set('retry');
        delay = Math.min(30000, 2000 * 2 ** Math.min(4, this.failures++));
      }
    } finally {
      this.running = false;
      if (this.ready() && delay !== undefined) this.schedule(delay);
      else if (this.ready() && this.pending() && this.activity() === 'idle') this.schedule(0);
    }
  }
}
