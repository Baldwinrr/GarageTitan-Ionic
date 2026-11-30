# Verificación pública AP4

- Android API 37, GarageTitan Ionic Evolución 1.4.0, código 6. SHA-256 del APK firmado y del instalado `13e69b262c98460c33079ac3f1041ca2f174b5808a255145b0f942e2a82f60dd`. La firma local de pruebas usa el certificado con SHA-256 `39805850a0072b90695c8c06c3e09767e71557276afe972e875d963147e6d9ad`.
- Los 64 archivos de la compilación Angular y los 66 activos de Capacitor coinciden byte por byte con sus entradas en el APK. El código productivo está en la etiqueta `v1.4.0`.
- `npm ls` verificó Capacitor Network 8.0.1 e Ionic Storage 4.0.0. `npx --no-install cap sync android` terminó con código 0 e identificó Capacitor Network como complemento nativo.
- La transición a modo avión informó `airplane_mode_on=1`, `wifi_on=0`, `mobile_data=0`. Se observó 1 pendiente tras cerrar y abrir Android. Al reconectar, Android mostró 0 pendientes con acuse. El receptor pasó de 1 vehículo y 0 mantenimientos a 1 vehículo y 1 mantenimiento. La consulta directa de SQLite verificó la relación y [la página del receptor](05-receptor.png) la mostró.
- Pasaron TypeScript, ESLint, producción Angular, 17 pruebas TypeScript, 1 JVM, 22 Playwright y 2 instrumentadas de la suite. Lint Android debug y release sin incidencias.
- Las capturas de Android corresponden al APK definitivo. La evidencia usa solamente registros ficticios. El resumen [recepcion-sqlite.json](recepcion-sqlite.json) presenta los recuentos y el vínculo comprobado de la prueba.
