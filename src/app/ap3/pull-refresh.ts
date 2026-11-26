import { Directive, output } from '@angular/core';

@Directive({
  selector: 'ion-refresher[gtPullRefresh]',
  host: { '(ionRefresh)': 'refresh($event)' },
})
export class PullRefresh {
  readonly reload = output<(task: Promise<void>) => void>();

  async refresh(event: CustomEvent): Promise<void> {
    let pending: Promise<void> = Promise.resolve();
    this.reload.emit(task => { pending = task; });
    try { await pending; }
    finally { await (event.target as HTMLIonRefresherElement).complete(); }
  }
}
