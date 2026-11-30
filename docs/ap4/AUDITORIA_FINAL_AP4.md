# Auditoría final AP4 · GarageTitan Ionic Evolución 1.4.0

| Criterio técnico de nivel Excelente | Estado | Evidencia |
|---|---|---|
| Detector con Capacitor Network | Cumple | `@capacitor/network` 8.0.1. `Network.getStatus()`, listener `networkStatusChange` e indicador con punto verde en línea y rojo sin conexión. Cambios comprobados en Android API 37 mediante modo avión real con Wi-Fi y datos apagados. |
| Persistencia y sincronización | Cumple | `@ionic/storage` 4.0.0, IndexedDB transaccional y cola. Guardado de Cambio de filtro de aire para Hyundai Tucson 2021 sin red, un pendiente tras reabrir, cero al reconectar y una fila relacionada en SQLite. El receptor mostró el registro persistido. |
| Documentación | Cumple | Diagrama, capturas reales, código comentado, cuatro párrafos de arquitectura, reproducción y referencia exacta de la revisión publicada. |

## Identidad y regresión

- APK firmado de GarageTitan Ionic Evolución 1.4.0, código Android 6. La etiqueta pública señala la revisión que introduce el color del indicador. La rama académica añade documentación y evidencia. La comprobación compara archivos productivos de la rama y la etiqueta y coteja 64 activos Angular y 66 activos Capacitor con el APK.
- TypeScript, ESLint, Angular de producción y `npx --no-install cap sync android` terminaron correctamente. Pasaron 17 pruebas TypeScript, 1 JVM, 22 Playwright y 2 instrumentadas contra el APK firmado final. Lint Android debug y release sin incidencias.
- La auditoría anterior conserva la migración 1.3.1 → 1.4.0 con 21 entradas de respaldo idénticas y las pruebas generales de módulos. Connect entre dos dispositivos y la transcripción real permanecen en V20 de validación general.
- Al reabrir el viejo perfil secundario, WebView devolvió literalmente `Failed to read large IndexedDB value`. Se preservó el directorio anterior de IndexedDB del usuario de grabación mediante un movimiento dentro de su propio espacio privado. Se usó un garaje ficticio ligero para repetir la prueba y preparar la grabación. El usuario propietario y los AVD académicos anteriores permanecen separados.

## Entrega y pendientes

- **Obligatorio AP4**. ZIP académico con las tres carpetas y el archivo de enlaces. El video individual se entrega por separado.
- **Complementos técnicos**. APK, fuente completa, enlaces, huellas, constancia de auditoría, apoyo HEI, investigación AT4 y guía de grabación.
- **Pendientes personales**. Grabación y entrega del video, composición visual de AT4 en Figma con exportación a PDF y autoevaluación Moodle. `Guia_Conectividad_Ionic.pdf` no se localizó. La auditoría emplea la consigna recibida y distingue su cotejo técnico de la nota oficial.
