import { Directive, output } from '@angular/core';

@Directive({
  selector: 'ion-refresher[gtPullRefresh]',
  host: { '(ionRefresh)': 'refresh($event)' },
})
export class PullRefresh {
  readonly reload = output<void>();

  async refresh(event: CustomEvent): Promise<void> {
    try { this.reload.emit(); }
    finally { await (event.target as HTMLIonRefresherElement).complete(); }
  }
}
