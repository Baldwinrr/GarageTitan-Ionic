import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonCard, IonLabel, IonItem, IonIcon } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { participant } from '../data/academy';

@Component({
  selector: 'gt-profile',
  imports: [Frame, IonCard, IonLabel, IonItem, IonIcon, RouterLink],
  template: `
    <gt-frame>
      <header class="page-heading"><p class="eyebrow">UAPA · TAREA 4</p><h1>Mi perfil</h1></header>
      <ion-card class="hero profile-hero">
        <div class="hero-art" aria-hidden="true"><ion-icon name="car-sport-outline" /></div>
        <div class="avatar" aria-hidden="true">{{ profile.initials }}</div>
        <div class="hero-copy">
          <p class="eyebrow">PARTICIPANTE</p>
          <ion-label class="full-name">{{ profile.name }}</ion-label>
          <p class="hero-caption">{{ profile.modality }}</p>
        </div>
      </ion-card>
      <section aria-labelledby="academic-details">
        <h2 id="academic-details">Información académica</h2>
        <div class="panel rows">
          @for (field of fields; track field.label) {
            <ion-item lines="none">
              <span class="row-icon" slot="start"><ion-icon [name]="field.icon" aria-hidden="true" /></span>
              <ion-label><p>{{ field.label }}</p><h3>{{ field.value }}</h3></ion-label>
            </ion-item>
          }
        </div>
      </section>
      <a class="secondary-link panel" routerLink="/garaje">
        <span class="row-icon"><ion-icon name="car-outline" aria-hidden="true" /></span>
        <span><strong>Mi garaje</strong><small>Registro local de vehículos</small></span>
        <ion-icon class="link-arrow" name="chevron-forward-outline" aria-hidden="true" />
      </a>
    </gt-frame>
  `,
})
export class Profile {
  readonly profile = participant;
  readonly fields = [
    { label: 'Matrícula', value: participant.enrollment, icon: 'id-card-outline' },
    { label: 'Asignatura', value: participant.subject, icon: 'phone-portrait-outline' },
    { label: 'Universidad', value: participant.university, icon: 'school-outline' },
  ];
}
