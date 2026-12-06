# GarageTitan Ionic Edition

GarageTitan Ionic Evolución **1.5.0** consolida Wi-Fi Direct para compartir fichas de vehículos entre dos Android. Consulta [la arquitectura y el contenido académico](docs/tarea5/ARQUITECTURA.md), [la auditoría](docs/tarea5/AUDITORIA_TAREA5.md) y [la preparación de la grabación](docs/tarea5/GUIA_GRABACION_TAREA5.md).

## Semana 4 · AP4

GarageTitan Ionic Evolución **1.4.0** añade guardado y sincronización de altas ficticias en el laboratorio AP4. Consulta [la preparación de la demostración](docs/ap4/REPRODUCIR.md), [la arquitectura](docs/ap4/ARQUITECTURA.md), [la matriz](docs/ap4/MATRIZ.md) y [la auditoría final](docs/ap4/AUDITORIA_FINAL_AP4.md).


GarageTitan es un garaje local para administrar vehículos, registrar mantenimientos y reunir sus fotografías. La versión 1.2.0 desarrolla AP3 de Programación de Dispositivos Móviles. El perfil público usa una identidad de demostración.

<table>
<tr><th>Mi garaje</th><th>Servicios</th><th>Galería</th></tr>
<tr>
<td><img width="205" alt="Mi garaje con el vehículo Cobre QA" src="docs/capturas/01-garaje-telefono.png"></td>
<td><img width="205" alt="Servicios con un mantenimiento guardado" src="docs/capturas/02-servicios-telefono.png"></td>
<td><img width="205" alt="Galería con la imagen de inspección" src="docs/capturas/03-galeria-telefono.png"></td>
</tr>
</table>

## Tecnología

Ionic 8, Angular 22, TypeScript y Capacitor 8. Los registros se conservan en el almacenamiento del dispositivo. Las tres pantallas usan componentes Ionic reales. GarageTitan Connect conserva el flujo Android de fichas por Wi‑Fi Direct.

## Requisitos y ejecución

- Node.js 24.15 o posterior dentro de la rama 24 y npm.
- Para Android, Android Studio con JDK compatible con Gradle 9.6, SDK API 37 y Build Tools 36.0.0.
- Chromium o Microsoft Edge para las pruebas E2E.

```sh
npm ci
npm start
```

Abre la dirección local que indica Angular. Para compilar, revisar tipos y ejecutar las pruebas:

```sh
npm run build
npm run check
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
```

Si Edge ya está instalado, puedes usar `PLAYWRIGHT_CHANNEL=msedge npm run test:e2e`. El informe de la suite queda en `evidence/web-results.json`.

### APK Android

```sh
npm run build
npm run sync:android
cd android
./gradlew assembleDebug
```

Configura `JAVA_HOME` y `ANDROID_HOME` en tu terminal o abre la carpeta `android` en Android Studio. El APK se genera en `android/app/build/outputs/apk/debug/app-debug.apk`. Android Emulator debe arrancar en ventana independiente para usar la interfaz multitáctil de macOS.

## Navegación y gestos

Crea un vehículo desde **Mi garaje**. Usa el menú superior para ir a **Servicios** o **Galería**. El botón flotante de Servicios registra un mantenimiento y el de Galería importa una imagen PNG, JPEG o WebP de hasta 1 MB. La imagen ficticia de inspección está en `tests/fixtures/inspeccion-qa.png`.

| Gesto | Cómo probarlo |
|---|---|
| Swipe | En Servicios, arrastra una fila hacia la izquierda. Pulsa **Eliminar** en la opción roja y luego **Confirmar eliminación**. Prueba primero con un registro de ensayo. Mi garaje también ofrece el gesto. |
| Pull-to-refresh | Desde la parte superior de Mi garaje, Servicios o Galería, arrastra el contenido hacia abajo y suelta. El indicador termina tras leer los datos persistidos. |
| Pinch/Zoom | Abre una imagen de Galería, separa dos contactos y vuelve a juntarlos. Observa el porcentaje. Los botones **Ampliar imagen**, **Reducir imagen** y **Restablecer** ofrecen un acceso alternativo. |
| Long-press | Mantén pulsado el nombre de un vehículo sin mover el puntero hasta abrir el diálogo de acciones. Desde ahí puedes consultar, editar o compartir. Un toque corto abre sus servicios. |

En una ventana de al menos 992 píxeles CSS, `ion-split-pane` mantiene visible el menú al lado de la vista. [Panel de tableta en ejecución](docs/capturas/09-split-pane-tablet.png) · [Efecto del zoom](docs/capturas/11-pinch-desde-android.png)

[Controles multitáctiles del Android Emulator](https://developer.android.com/studio/run/emulator) · [Componentes Ionic](https://ionicframework.com/docs/components)

## Edición Evolución 1.3.1

La rama `estable/evolucion-1.3.1` continúa la revisión visual de AP3 con almacenamiento aislado y módulos vehiculares. Consulta [cómo iniciar la edición](docs/evolucion/INICIO.md), [la auditoría inicial](docs/evolucion/AUDITORIA_INICIAL.md) [las decisiones técnicas](docs/evolucion/TECNOLOGIA.md) y [la auditoría final](docs/evolucion/AUDITORIA_FINAL.md).
