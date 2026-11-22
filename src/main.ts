import 'zone.js';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Component, inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouteReuseStrategy, Routes } from '@angular/router';
import { IonApp, IonicRouteStrategy, MenuController, provideIonicAngular } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addOutline, arrowBackOutline, arrowDownCircleOutline, bookOutline, cameraOutline, closeOutline, constructOutline, expandOutline, imagesOutline, trashOutline, carOutline, carSportOutline, chevronForwardOutline, codeSlashOutline, idCardOutline, moonOutline, personCircleOutline, phonePortraitOutline, schoolOutline, sunnyOutline, wifiOutline } from 'ionicons/icons';
import { Tabs } from './app/tabs';
import { Profile } from './app/pages/profile';
import { Definitions, Languages } from './app/pages/catalog';
import { Navigation } from './app/ap3/navigation';
import { Garage } from './app/pages/garage';

const routes: Routes = [
  { path: 'tabs', component: Tabs, children: [
    { path: 'perfil', component: Profile },
    { path: 'lenguajes', component: Languages },
    { path: 'definiciones', component: Definitions },
    { path: '', redirectTo: 'perfil', pathMatch: 'full' },
  ] },
  { path: 'garaje', component: Garage },
  { path: 'servicios', loadComponent: () => import('./app/pages/services').then(m => m.Services) },
  { path: 'galeria', loadComponent: () => import('./app/pages/gallery').then(m => m.Gallery) },
  { path: 'connect', loadComponent: () => import('./app/pages/connect').then(m => m.ConnectPage) },
  { path: '', redirectTo: 'tabs/perfil', pathMatch: 'full' },
  { path: '**', redirectTo: 'tabs/perfil' },
];

@Component({
  selector: 'gt-app',
  imports: [IonApp, Navigation],
  template: '<ion-app><gt-navigation /></ion-app>',
})
class App {
  constructor() {
    const menu = inject(MenuController);
    if (!Capacitor.isNativePlatform()) return;
    void CapacitorApp.addListener('backButton', async ({ canGoBack }) => {
      if (await menu.isOpen('garage-navigation')) { await menu.close('garage-navigation'); return; }
      const dialog = document.querySelector<HTMLDialogElement>('dialog[open]');
      if (dialog) { dialog.close(); return; }
      if (canGoBack) window.history.back();
      else void CapacitorApp.exitApp();
    }).catch(error => console.error('No se pudo habilitar el botón Atrás', error));
  }
}

addIcons({ addOutline, arrowBackOutline, arrowDownCircleOutline, bookOutline, cameraOutline, closeOutline, constructOutline, expandOutline, imagesOutline, trashOutline, carOutline, carSportOutline, chevronForwardOutline, codeSlashOutline,
  idCardOutline, moonOutline, personCircleOutline, phonePortraitOutline, schoolOutline, sunnyOutline, wifiOutline });

bootstrapApplication(App, { providers: [
  // Capacitor ya entrega Atrás al manejador de App; mantiene una sola ruta de despacho.
  provideIonicAngular({ mode: 'md', animated: false, hardwareBackButton: false }),
  provideRouter(routes),
  { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
] }).catch(error => console.error('No se pudo iniciar GarageTitan Ionic', error));
