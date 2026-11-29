import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonHeader, IonToolbar, IonContent, IonIcon, IonMenuButton } from '@ionic/angular/standalone';
import { ThemeService } from './theme.service';
import { NetworkIndicator } from './ap4/network-indicator';

@Component({
  selector: 'gt-frame',
  imports: [IonHeader, IonToolbar, IonContent, IonIcon, IonMenuButton, RouterLink, NetworkIndicator],
  host: { class: 'ion-page' },
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <div class="masthead">
          <div class="brand">
            <span class="brand-icon"><ion-icon name="car-sport-outline" aria-hidden="true" /></span>
            <div><strong>GarageTitan</strong><gt-network-indicator /></div>
          </div>
          <div class="header-actions">
            <ion-menu-button menu="garage-navigation" aria-label="Abrir navegación" />
            @if (returnPath()) {
              <a class="icon-control" [routerLink]="returnPath()" [attr.aria-label]="returnLabel()">
                <ion-icon name="arrow-back-outline" aria-hidden="true" />
              </a>
            }
            <button class="icon-control" type="button" aria-label="Tema oscuro" [attr.aria-pressed]="theme.dark()" (click)="theme.toggle()">
              <ion-icon [name]="theme.dark() ? 'sunny-outline' : 'moon-outline'" aria-hidden="true" />
            </button>
          </div>
        </div>
        <gt-network-indicator [details]="true" />
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ng-content select="[slot=fixed]" />
      <main class="page-inner"><ng-content /></main>
    </ion-content>
  `,
})
export class Frame {
  readonly theme = inject(ThemeService);
  readonly returnPath = input<string>();
  readonly returnLabel = input('Volver al perfil');
}
