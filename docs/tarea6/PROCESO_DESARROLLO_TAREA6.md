# Proceso de desarrollo · Tarea 6

1. Se aisló el trabajo local en `desarrollo/tarea6-1.6.0`, desde la línea base auditada de Tarea 5. Se ejecutaron TypeScript, ESLint, 19 unitarias TypeScript, compilación Angular, 22 Playwright en Edge y el build Android de referencia con JVM y Lint. Las referencias y entregas publicadas de 1.5.0 se preservan.
2. Se añadió Location como ruta diferida y se fijaron las cuatro dependencias y sus tipos. Se separó el cálculo geométrico del proveedor y del mapa. Se revisó el ciclo de vida de permisos, errores y observadores.
3. Se sincronizó Capacitor, se compiló con el JDK 21 requerido por Geolocation y se instaló una release local 1.6.0 con código 8. El certificado de desarrollo es el mismo que el del APK 1.5.0 entregado anteriormente. La actualización se comprobó con datos ficticios persistidos en Android.
4. Se ejecutaron pruebas unitarias, web, JVM, instrumentadas y de proveedores Android en el AVD. Las evidencias mantienen la distinción entre las lecturas virtuales, las pruebas web y los escenarios todavía pendientes.

## Reconstrucción

Con Node **24.22.3** o compatible con `^24.15.0`, Java **21** y SDK Android con API **37** y Build Tools **36.0.0**, desde la raíz del ZIP:

```sh
npm ci
npm run check
npm run lint
npm test
PLAYWRIGHT_CHANNEL=msedge npm run test:e2e
npm run build
npm run sync:android
cd android
./gradlew :app:assembleRelease :app:testDebugUnitTest :app:lintDebug :app:lintRelease
```

Capacitor copia los activos Angular generados. Gradle produce el APK release sin firmar. Para instalar, alinéalo con `zipalign` y fírmalo con `apksigner` usando tu propia clave. Para actualizar una instalación concreta se necesita el mismo certificado que tenía su APK. El ZIP excluye claves, SDK, AVD, dependencias instaladas y cachés. La versión 1.6.0 permanece local hasta revisión y autorización de publicación.
