import 'zone.js';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Component, inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouteReuseStrategy, Routes } from '@angular/router';
import { IonApp, IonicRouteStrategy, MenuController, provideIonicAngular } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { homeOutline, calendarOutline, documentTextOutline, settingsOutline, speedometerOutline, statsChartOutline, addOutline, arrowBackOutline, arrowDownCircleOutline, bookOutline, cameraOutline, closeOutline, constructOutline, expandOutline, imagesOutline, trashOutline, carOutline, carSportOutline, chevronForwardOutline, codeSlashOutline, idCardOutline, locationOutline, moonOutline, personCircleOutline, phonePortraitOutline, schoolOutline, sunnyOutline, wifiOutline } from 'ionicons/icons';
import { Navigation } from './app/ap3/navigation';
import { SyncService } from './app/ap4/sync.service';
import { Reminders } from './app/workspace/reminders';
import { WorkspaceStore } from './app/workspace/store';

const routes: Routes = [
  { path: 'tabs', loadComponent: () => import('./app/tabs').then(m => m.Tabs), children: [
    { path: 'perfil', loadComponent: () => import('./app/pages/profile').then(m => m.Profile) },
    { path: 'lenguajes', loadComponent: () => import('./app/pages/catalog').then(m => m.Languages) },
    { path: 'definiciones', loadComponent: () => import('./app/pages/catalog').then(m => m.Definitions) },
    { path: '', redirectTo: 'perfil', pathMatch: 'full' },
  ] },
  { path: 'inicio', loadComponent: () => import('./app/workspace/overview').then(m => m.Overview) },
  { path: 'gastos', loadComponent: () => import('./app/workspace/overview').then(m => m.Expenses) },
  { path: 'combustible', data: { kind: 'fuel' }, loadComponent: () => import('./app/workspace/log-page').then(m => m.LogPage) },
  { path: 'planes', data: { kind: 'plans' }, loadComponent: () => import('./app/workspace/log-page').then(m => m.LogPage) },
  { path: 'documentos', data: { kind: 'documents' }, loadComponent: () => import('./app/workspace/log-page').then(m => m.LogPage) },
  { path: 'ubicacion', loadComponent: () => import('./app/location/location-page').then(m => m.LocationPage) },
  { path: 'configuracion', loadComponent: () => import('./app/workspace/settings').then(m => m.Settings) },
  { path: 'garaje', loadComponent: () => import('./app/pages/garage').then(m => m.Garage) },
  { path: 'servicios', loadComponent: () => import('./app/pages/services').then(m => m.Services) },
  { path: 'galeria', loadComponent: () => import('./app/pages/gallery').then(m => m.Gallery) },
  { path: 'connect', loadComponent: () => import('./app/pages/connect').then(m => m.ConnectPage) },
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },
  { path: '**', redirectTo: 'inicio' },
];

@Component({
  selector: 'gt-app',
  imports: [IonApp, Navigation],
  template: '<ion-app><gt-navigation /></ion-app>',
})
class App {
  constructor() {
    const menu = inject(MenuController);
    inject(Reminders);
    inject(SyncService);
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

addIcons({ homeOutline, calendarOutline, documentTextOutline, settingsOutline, speedometerOutline, statsChartOutline, addOutline, arrowBackOutline, arrowDownCircleOutline, bookOutline, cameraOutline, closeOutline, constructOutline, expandOutline, imagesOutline, trashOutline, carOutline, carSportOutline, chevronForwardOutline, codeSlashOutline,
  idCardOutline, locationOutline, moonOutline, personCircleOutline, phonePortraitOutline, schoolOutline, sunnyOutline, wifiOutline });

bootstrapApplication(App, { providers: [
  // Capacitor ya entrega Atrás al manejador de App; mantiene una sola ruta de despacho.
  provideIonicAngular({ mode: 'md', animated: false, hardwareBackButton: false }),
  provideRouter(routes),
  provideAppInitializer(() => inject(WorkspaceStore).initialize()),
  { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
] }).catch(error => console.error('No se pudo iniciar GarageTitan Ionic', error));
