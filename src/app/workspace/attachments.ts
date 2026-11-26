import { Component, computed, inject, input, signal } from '@angular/core';
import type { Attachment } from './model';
import { dataUrl, exportFile, isAndroid, platform, transferFile } from './platform';
import { WorkspaceStore } from './store';
import { maxAttachment, mimeTypes } from './validation';

export async function verifyFile(file: Blob): Promise<void> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const header = new TextDecoder('ascii').decode(bytes);
  const valid = file.type === 'application/pdf' ? header.startsWith('%PDF-')
    : file.type === 'image/png' ? bytes[0] === 137 && header.slice(1, 4) === 'PNG'
      : file.type === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
        : file.type === 'image/webp' && header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP';
  if (!valid) throw new Error('El contenido no coincide con el formato del adjunto.');
}

@Component({
  selector: 'gt-attachment-list',
  template: `
    <div class="workspace-attachments">
      @for (file of files(); track file.id) {
        <div class="form-actions">
          <button type="button" class="text-control" (click)="open(file, viewer)">Abrir {{ file.name }}</button>
          @if (removing() === file.id) {
            <button type="button" class="text-control danger-control" (click)="remove(file.id)">Confirmar eliminación</button>
            <button type="button" class="text-control" (click)="removing.set('')">Conservar</button>
          } @else { <button type="button" class="text-control danger-control" (click)="removing.set(file.id)" [attr.aria-label]="'Retirar ' + file.name">Retirar</button> }
        </div>
      }
      <div class="form-actions">
        <button type="button" class="text-control" [disabled]="busy()" (click)="choose(picker)">Adjuntar archivo</button>
        @if (android) { <button type="button" class="text-control" [disabled]="busy()" (click)="camera()">Tomar foto</button> }
      </div>
      <input #picker type="file" hidden accept="image/png,image/jpeg,image/webp,application/pdf" (change)="picked(picker)" />
      <p class="ap3-feedback" role="status">{{ status() }}</p>
      <dialog #viewer class="ap3-dialog" aria-label="Vista del adjunto" (close)="preview.set('')">
        <img [src]="preview()" [alt]="previewName()" class="workspace-attachment-preview" />
        <button class="text-control" type="button" (click)="viewer.close()">Cerrar</button>
      </dialog>
    </div>`,
})
export class AttachmentList {
  readonly owner = input.required<Attachment['owner']>();
  readonly parentId = input.required<string>();
  private readonly store = inject(WorkspaceStore);
  readonly files = computed(() => this.store.data().attachments.filter(row => row.owner === this.owner() && row.parentId === this.parentId()));
  readonly android = isAndroid;
  readonly removing = signal('');
  readonly status = signal('');
  readonly busy = signal(false);
  readonly preview = signal('');
  readonly previewName = signal('');

  choose(input: HTMLInputElement) {
    if (!isAndroid) { input.click(); return; }
    void this.add(transferFile(platform.openFile({ mime: '*/*', limit: maxAttachment })));
  }

  camera() { void this.add(transferFile(platform.takePhoto()), 'Fotografía.jpg'); }

  picked(input: HTMLInputElement) {
    const file = input.files?.item(0);
    if (file) void this.add(Promise.resolve(file), file.name);
    input.value = '';
  }

  private async add(pending: Promise<Blob | undefined>, name?: string) {
    this.busy.set(true);
    try {
      const data = await pending;
      if (!data) return;
      if (data.size > maxAttachment || !mimeTypes.includes(data.type)) throw new Error('Elige una imagen PNG, JPEG, WebP o un PDF de hasta 20 MB.');
      await verifyFile(data);
      const row = { id: crypto.randomUUID(), owner: this.owner(), parentId: this.parentId(), data,
        name: (name || (data.type === 'application/pdf' ? 'Comprobante.pdf' : 'Fotografía')).slice(0, 120) };
      await this.store.update(current => ({ ...current, attachments: [...current.attachments, row] }));
      this.status.set('Adjunto guardado.');
    } catch (error) { this.status.set((error as Error).message); }
    finally { this.busy.set(false); }
  }

  async open(file: Attachment, viewer: HTMLDialogElement) {
    try {
      if (file.data.type === 'application/pdf') {
        const opened = await exportFile(file.data, file.name, isAndroid ? 'view' : 'save');
        if (opened) this.status.set(isAndroid ? 'El PDF se abrió en una aplicación de Android.' : 'El PDF se descargó.');
      } else {
        this.previewName.set(file.name);
        this.preview.set(await dataUrl(file.data));
        viewer.showModal();
      }
    } catch (error) { this.status.set((error as Error).message); }
  }

  async remove(id: string) {
    try {
      await this.store.update(data => ({ ...data, attachments: data.attachments.filter(row => row.id !== id) }));
      this.removing.set('');
      this.status.set('Adjunto retirado.');
    } catch (error) { this.status.set((error as Error).message); }
  }
}
