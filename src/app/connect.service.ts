import { Injectable } from '@angular/core';
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { type SharedVehicle } from './data/connect';

export type Outcome = 'imported' | 'duplicate' | 'rejected';
export type Phase = Outcome | 'idle' | 'preparing' | 'ready' | 'searching' | 'found' | 'empty' | 'connecting' |
  'consent' | 'connected' | 'awaitingOffer' | 'sending' | 'incoming' | 'resolving' |
  'error' | 'timeout' | 'cancelled' | 'disconnected' | 'unconfirmed';

export interface ConnectState {
  readonly phase: Phase;
  readonly message: string;
  readonly supported: boolean;
  readonly wifi: boolean;
  readonly location: boolean;
  readonly permission: boolean;
  readonly active: boolean;
  readonly device: string;
  readonly partner: string;
  readonly peers: readonly { readonly id: string; readonly name: string }[];
  readonly offer?: SharedVehicle;
}

export const initialState: ConnectState = {
  phase: 'idle', message: '', active: false, supported: false, wifi: false,
  location: false, permission: false, device: '', partner: '', peers: [],
};

interface GarageConnectPlugin {
  status(): Promise<ConnectState>;
  requestAccess(): Promise<ConnectState>;
  openSettings(data: { section: 'wifi' | 'location' | 'app' }): Promise<void>;
  discover(): Promise<void>;
  prepare(): Promise<void>;
  pair(data: { peerId: string }): Promise<void>;
  accept(): Promise<void>;
  send(data: SharedVehicle): Promise<void>;
  decide(data: { id: string; outcome: Outcome }): Promise<void>;
  cancel(): Promise<void>;
  addListener(eventName: 'state', listener: (state: ConnectState) => void): Promise<PluginListenerHandle>;
}

@Injectable({ providedIn: 'root' })
export class ConnectService {
  readonly available = Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('GarageConnect');
  readonly link = registerPlugin<GarageConnectPlugin>('GarageConnect');
}
