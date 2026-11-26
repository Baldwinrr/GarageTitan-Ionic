import type { Vehicle } from '../data/vehicles';
import type { WorkshopRecords, ServiceEntry } from '../ap3/records';

export const fuels = ['Gasolina', 'Diésel', 'GLP', 'Híbrido', 'Eléctrico'] as const;
export const categories = ['Aceite y filtros', 'Frenos', 'Neumáticos', 'Eléctrico', 'Refrigeración', 'Suspensión', 'Transmisión', 'Aire acondicionado', 'General'] as const;
export const documentTypes = ['Seguro', 'Matrícula', 'Marbete', 'Inspección', 'Factura', 'Otro'] as const;
export type ThemeMode = 'system' | 'light' | 'dark';
export type Fuel = typeof fuels[number];
export type Category = typeof categories[number];
export type DocumentType = typeof documentTypes[number];

export interface FuelEntry {
  id: string; vehicleId: string; date: string; km: number; cents: number;
  ml: number; full: boolean; fuel: Fuel; station: string;
}

export interface Plan {
  id: string; vehicleId: string; title: string; category: Category;
  intervalKm?: number; intervalMonths?: number; baseDate?: string; baseKm?: number;
}

export interface VehicleDocument {
  id: string; vehicleId: string; title: string; type: DocumentType; date: string; expiry?: string; notes: string;
}

export interface Attachment {
  id: string; parentId: string; owner: 'service' | 'document'; name: string; data: Blob;
}

export interface Workspace extends WorkshopRecords {
  vehicles: Vehicle[];
  fuel: FuelEntry[];
  plans: Plan[];
  documents: VehicleDocument[];
  attachments: Attachment[];
  primary: string;
  reminders: boolean;
  theme: ThemeMode;
}

export type LogKind = 'fuel' | 'plans' | 'documents';
export type LogEntry = FuelEntry | Plan | VehicleDocument;
export type CalendarService = ServiceEntry & { category: Category; km: number; cents: number };

export function emptyWorkspace(): Workspace {
  return { vehicles: [], services: [], photos: [], fuel: [], plans: [], documents: [], attachments: [], primary: '', reminders: false, theme: 'system' };
}
