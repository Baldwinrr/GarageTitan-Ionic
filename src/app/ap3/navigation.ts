import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IonContent, IonHeader, IonIcon, IonMenu, IonRouterOutlet, IonSplitPane, IonToolbar } from '@ionic/angular/standalone';

@Component({
  selector: 'gt-navigation',
  imports: [IonSplitPane, IonMenu, IonHeader, IonToolbar, IonContent, IonIcon, IonRouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <ion-split-pane contentId="ap3-content" [when]="menuReady() ? 'lg' : false">
      <ion-menu #menu menuId="garage-navigation" contentId="ap3-content" type="overlay" side="start" (ionMenuChange)="menuReady.set(true)">
        <ion-header class="ion-no-border">
          <ion-toolbar>
            <div class="ap3-menu-brand brand">
              <img src="assets/garage-icon.svg" alt="" width="46" height="46" />
              <div><strong>GarageTitan</strong><span class="edition">IONIC EDITION</span></div>
              <button class="icon-control ap3-menu-close" type="button" aria-label="Cerrar navegación" (click)="menu.close()">
                <ion-icon name="close-outline" aria-hidden="true" />
              </button>
            </div>
          </ion-toolbar>
        </ion-header>
        <ion-content>
          <nav class="ap3-nav" aria-label="Navegación principal">
            @for (entry of links; track entry.path) {
              <a [routerLink]="entry.path" routerLinkActive="ap3-nav-active" ariaCurrentWhenActive="page" (click)="menu.close()">
                <span class="row-icon"><ion-icon [name]="entry.icon" aria-hidden="true" /></span>{{ entry.label }}
              </a>
            }
          </nav>
        </ion-content>
      </ion-menu>
      <ion-router-outlet id="ap3-content" />
    </ion-split-pane>`,
})
export class Navigation {
  // Espera a que el menú escuche los eventos del split-pane antes de aplicar su breakpoint.
  readonly menuReady = signal(false);
  readonly links = [
    { path: '/inicio', label: 'Inicio', icon: 'home-outline' },
    { path: '/garaje', label: 'Mi garaje', icon: 'car-sport-outline' },
    { path: '/servicios', label: 'Servicios', icon: 'construct-outline' },
    { path: '/combustible', label: 'Combustible', icon: 'speedometer-outline' },
    { path: '/gastos', label: 'Gastos y consumo', icon: 'stats-chart-outline' },
    { path: '/planes', label: 'Planes de mantenimiento', icon: 'calendar-outline' },
    { path: '/documentos', label: 'Documentos', icon: 'document-text-outline' },
    { path: '/galeria', label: 'Galería', icon: 'images-outline' },
    { path: '/connect', label: 'GarageTitan Connect', icon: 'wifi-outline' },
    { path: '/ubicacion', label: 'GarageTitan Location', icon: 'location-outline' },
    { path: '/configuracion', label: 'Configuración', icon: 'settings-outline' },
    { path: '/tabs/perfil', label: 'Perfil académico', icon: 'school-outline' },
  ];
}
