import { Component } from '@angular/core';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel } from '@ionic/angular/standalone';

@Component({
  selector: 'gt-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom" aria-label="Pestañas académicas">
        <ion-tab-button tab="perfil" href="/tabs/perfil">
          <span class="tab-icon"><ion-icon name="person-circle-outline" aria-hidden="true" /></span>
          <ion-label>Perfil</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="lenguajes" href="/tabs/lenguajes">
          <span class="tab-icon"><ion-icon name="code-slash-outline" aria-hidden="true" /></span>
          <ion-label>Lenguajes</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="definiciones" href="/tabs/definiciones">
          <span class="tab-icon"><ion-icon name="book-outline" aria-hidden="true" /></span>
          <ion-label>Definiciones</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
})
export class Tabs {}
