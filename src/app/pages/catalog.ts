import { Component } from '@angular/core';
import { IonAccordion, IonAccordionGroup, IonCard, IonIcon, IonItem, IonLabel, IonList } from '@ionic/angular/standalone';
import { Frame } from '../frame';
import { languages } from '../data/academy';

@Component({
  selector: 'gt-languages',
  imports: [Frame, IonCard, IonIcon, IonItem, IonLabel, IonList],
  template: `
    <gt-frame>
      <header class="page-heading"><p class="eyebrow">GUÍA DE PROGRAMACIÓN</p><h1>Lenguajes</h1></header>
      <ion-card class="hero catalog-hero">
        <div class="hero-copy"><p class="eyebrow">EL CATÁLOGO</p><p class="hero-title">Cinco lenguajes</p>
        <p class="hero-caption">De las aplicaciones Android a la web.</p></div>
        <div class="hero-art" aria-hidden="true"><ion-icon name="code-slash-outline" /></div>
      </ion-card>
      <h2 id="catalog-title">Lenguajes de programación</h2>
      <ion-list class="rows panel" lines="none" role="list" aria-labelledby="catalog-title">
        @for (language of catalog; track language.id) {
          <ion-item role="listitem" data-language-row [attr.data-language]="language.id">
            <span slot="start" class="row-icon code-mark" aria-hidden="true">{{ language.mark }}</span>
            <ion-label><h3>{{ language.name }}</h3><p>{{ language.intro }}</p></ion-label>
          </ion-item>
        }
      </ion-list>
    </gt-frame>
  `,
})
export class Languages {
  readonly catalog = languages;
}

@Component({
  selector: 'gt-definitions',
  imports: [Frame, IonAccordion, IonAccordionGroup, IonCard, IonIcon, IonItem, IonLabel],
  template: `
    <gt-frame>
      <header class="page-heading"><p class="eyebrow">GUÍA DE PROGRAMACIÓN</p><h1>Definiciones</h1></header>
      <ion-card class="hero catalog-hero">
        <div class="hero-copy"><p class="eyebrow">EL GLOSARIO</p><p class="hero-title">Conceptos en breve</p>
        <p class="hero-caption">Abre un lenguaje para leer su definición.</p></div>
        <div class="hero-art" aria-hidden="true"><ion-icon name="book-outline" /></div>
      </ion-card>
      <h2 id="glossary-title">Glosario de lenguajes</h2>
      <ion-accordion-group class="glossary" aria-labelledby="glossary-title">
        @for (language of catalog; track language.id) {
          <ion-accordion [value]="language.id">
            <ion-item slot="header" lines="none">
              <span slot="start" class="row-icon code-mark" aria-hidden="true">{{ language.mark }}</span>
              <ion-label><h3>{{ language.name }}</h3><p>{{ language.area }}</p></ion-label>
            </ion-item>
            <div class="definition" slot="content"><p>{{ language.definition }}</p></div>
          </ion-accordion>
        }
      </ion-accordion-group>
    </gt-frame>
  `,
})
export class Definitions {
  readonly catalog = languages;
}
