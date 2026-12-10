import { Injectable, signal } from '@angular/core';
import { type PluginListenerHandle } from '@capacitor/core';
import { Motion } from '@capacitor/motion';

type Axes = { x: number; y: number; z: number };
function axes(value: { x: number | null; y: number | null; z: number | null } | null | undefined): Axes | null {
  if (!value) return null;
  const { x, y, z } = value;
  return typeof x === 'number' && typeof y === 'number' && typeof z === 'number' &&
    Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) ? { x, y, z } : null;
}

@Injectable()
export class MotionSession {
  readonly state = signal<'idle' | 'waiting' | 'active' | 'unavailable'>('idle');
  readonly data = signal<(Axes & { gravity: boolean }) | null>(null);
  private listener: PluginListenerHandle | null = null;
  private epoch = 0;
  private timeout: ReturnType<typeof setTimeout> | undefined;

  async start(): Promise<void> {
    if (this.state() === 'waiting' || this.state() === 'active') return;
    this.stop();
    const epoch = ++this.epoch;
    this.state.set('waiting');
    let last = 0;
    try {
      if (typeof DeviceMotionEvent === 'undefined') throw new Error('Sin DeviceMotionEvent');
      const permission = DeviceMotionEvent as typeof DeviceMotionEvent & { requestPermission?: () => Promise<string> };
      if (permission.requestPermission && await permission.requestPermission() !== 'granted') throw new Error('Permiso denegado');
      if (epoch !== this.epoch) return;
      const listener = await Motion.addListener('accel', event => {
        if (epoch !== this.epoch || performance.now() - last < 100) return;
        const linear = axes(event.acceleration), gravity = axes(event.accelerationIncludingGravity);
        const reading = gravity ?? linear;
        if (!reading) return;
        last = performance.now();
        this.state.set('active');
        this.data.set({ ...reading, gravity: !!gravity });
        this.monitor(epoch);
      });
      if (epoch !== this.epoch) await listener.remove();
      else {
        this.listener = listener;
        this.monitor(epoch);
      }
    } catch {
      if (epoch === this.epoch) this.unavailable();
    }
  }

  private monitor(epoch: number): void {
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => {
      if (epoch === this.epoch) this.unavailable();
    }, 4_000);
  }

  private unavailable(): void {
    this.stop();
    this.state.set('unavailable');
  }

  stop(): void {
    ++this.epoch;
    clearTimeout(this.timeout);
    const previous = this.listener;
    this.listener = null;
    this.state.set('idle');
    this.data.set(null);
    if (previous) void previous.remove().catch(error => console.error('No se pudo liberar el acelerómetro', error));
  }
}
