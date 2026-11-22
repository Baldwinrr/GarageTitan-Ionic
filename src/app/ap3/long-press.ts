import { Directive, ElementRef, inject, OnDestroy, output } from '@angular/core';

@Directive({
  selector: '[gtLongPress]',
  host: {
    '(pointerdown)': 'start($event)', '(pointermove)': 'move($event)',
    '(pointerup)': 'stop()', '(pointercancel)': 'stop()',
    '(pointerleave)': 'stop()', '(contextmenu)': 'context($event)',
  },
})
export class LongPress implements OnDestroy {
  private readonly host = inject(ElementRef<HTMLButtonElement>).nativeElement;
  private hold: { x: number; y: number; id: number } | null = null;
  private timeout: ReturnType<typeof setTimeout> | undefined;
  readonly gtLongPress = output<void>();

  start(event: PointerEvent): void {
    this.stop();
    if (!event.isPrimary || event.button !== 0) return;
    this.hold = { x: event.clientX, y: event.clientY, id: event.pointerId };
    this.timeout = setTimeout(() => {
      const suppress = (click: MouseEvent) => {
        if (click.detail) {
          click.preventDefault();
          click.stopImmediatePropagation();
        }
      };
      this.host.addEventListener('click', suppress, { capture: true, once: true });
      setTimeout(() => this.host.removeEventListener('click', suppress, true), 800);
      this.gtLongPress.emit();
    }, 550);
  }

  move(event: PointerEvent): void {
    const start = this.hold;
    if (start && (event.pointerId !== start.id || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10)) this.stop();
  }

  context(event: MouseEvent): void {
    if (this.hold) event.preventDefault();
  }

  stop(): void {
    clearTimeout(this.timeout);
    this.hold = null;
  }

  ngOnDestroy(): void { this.stop(); }
}
