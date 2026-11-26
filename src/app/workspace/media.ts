const pixelsLimit = 30_000_000;

function dimensions(bytes: Uint8Array, type: string): [number, number] | undefined {
  const header = new TextDecoder('ascii').decode(bytes.slice(0, 30));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (type === 'image/png' && bytes.length >= 24 && bytes[0] === 137 && header.slice(1, 4) === 'PNG' && header.slice(12, 16) === 'IHDR')
    return [view.getUint32(16), view.getUint32(20)];
  if (type === 'image/webp' && header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP' && bytes.length >= 30) {
    const tag = header.slice(12, 16);
    if (tag === 'VP8X') {
      const read24 = (i: number) => view.getUint16(i, true) + (view.getUint8(i + 2) << 16);
      return [read24(24) + 1, read24(27) + 1];
    }
    if (tag === 'VP8L' && bytes[20] === 47) {
      const bits = view.getUint32(21, true);
      return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
    if (tag === 'VP8 ' && bytes[23] === 157 && bytes[24] === 1 && bytes[25] === 42)
      return [view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff];
  }
  if (type !== 'image/jpeg' || bytes[0] !== 255 || bytes[1] !== 216) return;
  for (let offset = 2; offset + 3 < bytes.length;) {
    if (bytes[offset++] !== 255) return;
    while (bytes[offset] === 255) offset++;
    const marker = bytes[offset++] ?? 0;
    if (marker === 0xda || marker === 0xd9 || offset + 2 > bytes.length) return;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) return;
    const frame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (frame && length >= 8) return [view.getUint16(offset + 5), view.getUint16(offset + 3)];
    offset += length;
  }
  return undefined;
}

export async function checkImageHeader(file: Blob): Promise<void> {
  const sample = file.type === 'image/jpeg' ? 512 * 1024 : 30;
  const size = dimensions(new Uint8Array(await file.slice(0, sample).arrayBuffer()), file.type);
  if (!size || !size[0] || !size[1]) throw new Error('El contenido no coincide con el formato de imagen.');
  if (size[0] * size[1] > pixelsLimit) throw new Error('La imagen supera 30 megapíxeles. Reduce su resolución.');
}

export async function verifyFile(file: Blob): Promise<void> {
  if (file.type !== 'application/pdf') {
    await checkImageHeader(file);
    const image = await createImageBitmap(file).catch(() => { throw new Error('La imagen no se puede abrir.'); });
    image.close();
    return;
  }
  const start = await file.slice(0, 8).text();
  const end = await file.slice(Math.max(0, file.size - 2048)).text();
  if (!/^%PDF-\d\.\d/.test(start) || !/%%EOF\s*$/.test(end)) throw new Error('El contenido no coincide con un PDF completo.');
}
