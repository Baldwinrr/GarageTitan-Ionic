import { PDFDocument, PDFName, PDFString, StandardFonts, rgb } from 'pdf-lib';
import type { Vehicle } from '../data/vehicles';
import type { ServiceEntry } from '../ap3/records';
import { money, today } from './rules.ts';

export async function historyPdf(vehicle: Vehicle, entries: readonly ServiceEntry[]): Promise<Blob> {
  const doc = await PDFDocument.create();
  doc.setTitle('GarageTitan · Historial de mantenimiento');
  doc.setCreator('GarageTitan Ionic');
  doc.catalog.set(PDFName.of('Lang'), PDFString.of('es-DO'));
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage();
  let y = 774;
  let pageNo = 1;
  const width = 489;
  const x = 52;
  const ink = rgb(0.09, 0.19, 0.18);
  const accent = rgb(0.09, 0.33, 0.29);
  const glyphs = new Map<string, string>();
  const printable = (value: string) => Array.from(value.normalize('NFC'), char => {
    const known = glyphs.get(char);
    if (known !== undefined) return known;
    let result = char;
    try { regular.encodeText(char); }
    catch { result = '?'; }
    glyphs.set(char, result);
    return result;
  }).join('');
  const heading = () => {
    page.drawRectangle({ x, y: 766, width, height: 48, color: accent });
    page.drawText('GarageTitan  |  Historial de mantenimiento', { x: x + 14, y: 784, size: 17, font: bold, color: rgb(1, 1, 1) });
    page.drawText(`Página ${pageNo}  ·  Emitido ${today()}`, { x, y: 42, size: 9, font: regular, color: ink });
    y = 740;
  };
  const line = (value: string, size = 10, strong = false) => {
    for (const source of value.split(/\r?\n/)) {
      const font = strong ? bold : regular;
      let pending = printable(source.replace(/\t/g, ' '));
      while (pending.length) {
        if (y < 76) { page = doc.addPage(); pageNo++; heading(); }
        let low = 1;
        let high = pending.length;
        while (low < high) {
          const midpoint = Math.ceil((low + high) / 2);
          if (font.widthOfTextAtSize(pending.slice(0, midpoint), size) <= width) low = midpoint;
          else high = midpoint - 1;
        }
        let offset = low;
        const wordBoundary = pending.lastIndexOf(' ', offset - 1);
        if (offset < pending.length && wordBoundary > 0) offset = wordBoundary;
        page.drawText(pending.slice(0, offset), { x, y, size, font, color: ink });
        pending = pending.slice(offset).trimStart();
        y -= size + 4;
      }
    }
  };
  heading();
  line(vehicle.name, 18, true);
  line([vehicle.brand, vehicle.model, vehicle.year, vehicle.trim, vehicle.engine, vehicle.plate].filter(Boolean).join(' · '));
  line(`Odómetro actual: ${vehicle.km.toLocaleString('es-DO')} km`);
  y -= 12;
  const rows = entries.filter(row => row.vehicleId === vehicle.id).sort((a, b) => b.date.localeCompare(a.date));
  if (!rows.length) line('Este vehículo aún no tiene servicios registrados.');
  for (const row of rows) {
    if (y < 145) { page = doc.addPage(); pageNo++; heading(); }
    line(row.title, 12, true);
    line([row.date, row.category, row.km === undefined ? '' : row.km + ' km', row.cents === undefined ? '' : money(row.cents), row.workshop].filter(Boolean).join(' · '));
    if (row.notes) line(row.notes);
    if (row.nextDate || row.nextKm !== undefined) line(`Próximo: ${row.nextDate ?? ''}${row.nextKm === undefined ? '' : ' · ' + row.nextKm + ' km'}`);
    y -= 10;
  }
  line(`Total registrado: ${money(rows.reduce((sum, row) => sum + (row.cents ?? 0), 0))} · ${rows.length} servicios`, 12, true);
  return new Blob([new Uint8Array(await doc.save()).buffer], { type: 'application/pdf' });
}

export async function exampleDocument(vehicle: Vehicle, title: string, issue: string, expiry: string): Promise<Blob> {
  const doc = await PDFDocument.create();
  doc.setTitle('Ficha de control vehicular');
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage();
  const colour = rgb(.09, .27, .23);
  page.drawText('GarageTitan  |  Ficha de control', { x: 54, y: 760, size: 19, font: bold, color: colour });
  const lines = [title, vehicle.name, `Fecha de registro: ${issue}`, `Vencimiento registrado: ${expiry}`,
    'Constancia interna para organizar los documentos del vehículo.',
    'Datos ficticios · sin validez documental.'];
  lines.forEach((text, index) => page.drawText(text, { x: 54, y: 714 - 28 * index, size: 12, font: regular, color: colour }));
  return new Blob([new Uint8Array(await doc.save())], { type: 'application/pdf' });
}
