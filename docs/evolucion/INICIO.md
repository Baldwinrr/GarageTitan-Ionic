# Abrir GarageTitan Ionic Evolución 1.3.1

En este Mac, abre `tools/Abrir GarageTitan Ionic Evolución.command` en Finder. Arranca únicamente el emulador de la rama de evolución, instala el APK correspondiente y abre la aplicación. Los dos emuladores académicos AP3 conservan sus propias instalaciones y catálogos.

También puedes instalar `output/GarageTitan-Ionic-1.3.1.apk` en un dispositivo Android con el instalador del dispositivo o con Android Studio. Su identificador es `com.garagetitan.ionic.evolution`. Desde **Configuración → Cargar datos de presentación** se añaden 10 vehículos, 13 servicios, 30 repostajes, 10 planes, 10 documentos, 10 fichas PDF ficticias y 10 fotografías licenciadas a una instalación vacía. Los nombres de vehículos, cifras, talleres y comprobantes se usan como datos ficticios. Los créditos de imágenes están disponibles dentro de Configuración.

## Ejecutar y compilar desde fuentes

Se utilizó Node 24, el JDK de Android Studio, el SDK Android API 37 y el Gradle Wrapper del proyecto.

```sh
npm ci
npm start
npm run check
npm run lint
npm test
PLAYWRIGHT_CHANNEL=msedge npm run test:e2e
npm run build
npm run sync:android
cd android
./gradlew assembleDebug testDebugUnitTest lintDebug
```

El proyecto Android se puede abrir con `npx cap open android`. El APK de entrega es release sin depuración y usa la firma de pruebas local para compartir la instalación de Evolución 1.3.0. El APK reproducido localmente puede variar según la firma debug, la versión exacta de las herramientas y otras entradas del empaquetador. Las instrucciones históricas de Tarea 4, Tarea 5 y AP3 se preservan en los archivos anteriores y se refieren a sus entregas respectivas.
