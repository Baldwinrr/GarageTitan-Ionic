import type { Category } from './model.ts';

const words = ('cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve ' +
  'veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve').split(' ');
const quantities: Record<string, number> = { ...Object.fromEntries(words.map((word, value) => [word, value])),
  un: 1, una: 1, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500,
  seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900,
};

function integerFromVoice(text: string): string {
  const raw = text.trim();
  if (/^\d+$/.test(raw)) return raw;
  if (/^\d{1,3}([., ])\d{3}(?:\1\d{3})*$/.test(raw)) return raw.replace(/[., ]/g, '');
  let thousands = 0, group = 0, valid = false;
  for (const word of raw.split(/\s+/)) {
    if (word === 'y') continue;
    if (word === 'mil' && !thousands) { thousands = (group || 1) * 1000; group = 0; valid = true; }
    else if (Object.hasOwn(quantities, word)) { group += quantities[word] ?? 0; valid = true; }
    else return '';
  }
  return valid && group < 1000 ? String(thousands + group) : '';
}

function amountFromVoice(text: string): string {
  const raw = text.trim();
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(raw)) return raw.replace(/\./g, '').replace(',', '.');
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(raw)) return raw.replace(/,/g, '');
  if (/^\d+[.,]\d{1,2}$/.test(raw)) return raw.replace(',', '.');
  return integerFromVoice(raw);
}

export function parseDictation(text: string) {
  const normalized = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const pesos = normalized.match(/(?:costo|costaron|por) ([a-z\d., ]+?) pesos\b/)?.[1];
  const currency = normalized.match(/(?:rd\s*)?\$\s*(\d+(?:[., ]\d+)*)/)?.[1];
  const cost = amountFromVoice(currency ?? pesos ?? '');
  const km = integerFromVoice(normalized.match(/(?:kilometraje(?: de)?|a los|a las|en|con) ([a-z\d., ]+?) (?:km|kilometros)\b/)?.[1] ?? '');
  let category: Category = 'General';
  if (/(aceite|filtro)/.test(normalized)) category = 'Aceite y filtros';
  else if (/(freno|pastilla)/.test(normalized)) category = 'Frenos';
  else if (/(neumatic|goma)/.test(normalized)) category = 'Neumáticos';
  else if (/(bateria|bujia)/.test(normalized)) category = 'Eléctrico';
  else if (/transmision/.test(normalized)) category = 'Transmisión';
  return { title: text.trim().slice(0, 80), category, cost, km };
}
