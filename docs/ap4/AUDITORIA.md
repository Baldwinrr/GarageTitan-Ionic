# Auditoría de cierre local · GarageTitan Ionic Evolución 1.4.0

El APK Android 1.4.0 (`versionCode` 6) implementa el detector, el guardado local mediante Ionic Storage y el envío automático de altas ficticias a SQLite. En Android API 37 se guardó un vehículo y un mantenimiento con modo avión, Wi‑Fi y datos apagados. Los dos registros y su cola sobrevivieron al cierre del proceso. Tras reconectar, la recepción comprobada en SQLite dejó la cola en cero. Con la red activa y el receptor detenido, se conservó un alta adicional. El receptor reinició con los registros anteriores, recibió el nuevo alta por reintento y devolvió el mismo acuse al repetir una solicitud sin duplicar registros.

## Inventario técnico

- Detector y estado visual en `src/app/ap4/network.service.ts`, `network-indicator.ts`, `src/app/frame.ts` y `src/styles.css`.
- Persistencia, migración y cola en `src/app/ap4/workspace-storage.ts` y `src/app/workspace/store.ts`. Las altas conservan los identificadores actuales de los formularios de garaje y servicios.
- Transporte, contrato y receptor persistente en `src/app/ap4/sync.service.ts`, `protocol.ts` y `tools/ap4/receiver.mjs`.
- Interruptor de laboratorio en `src/app/workspace/settings.ts`. Permisos Android y política HTTP limitada al lazo local en `android/app/src/main`.
- Dependencias nuevas `@capacitor/network` 8.0.1 e `@ionic/storage` 4.0.0. La aplicación importa la clase `Storage` desde su servicio Angular, por lo que la envoltura `@ionic/storage-angular` no es necesaria. Node 24.22.3 para compilación y receptor. Ionic 8.8.20, Angular 22.3.0 y Capacitor 8.6.2 permanecen fijados.

## Matriz técnica

| Control | Estado | Evidencia |
|---|---|---|
| 1. Estado inicial con conexión | Verificado | APK Android, indicador En línea y receptor disponible. |
| 2. Modo avión con Wi‑Fi y datos desactivados | Verificado | Android reportó `airplane_mode_on=1`, `wifi_on=0`, `mobile_data=0`. |
| 3. Actualización automática del indicador | Verificado | El APK cambió a Sin conexión tras el cambio del sistema. |
| 4. Alta de vehículo sin conexión | Verificado | Toyota Corolla AP4, 86 400 km. Un pendiente. |
| 5. Alta de mantenimiento sin conexión | Verificado | Cambio de aceite AP4, asociado al Corolla. Dos pendientes y receptor vacío. |
| 6. Persistencia mediante Ionic Storage | Verificado | Controlador real, escritura confirmada y lectura de la misma base tras abrir el proceso. |
| 7. Persistencia de cola tras cerrar y reabrir | Verificado | Cierre del proceso vía ADB, arranque sin red y dos pendientes visibles. |
| 8. Reconexión | Verificado | Se desactivó el modo avión y Android volvió a mostrar En línea. |
| 9. Sincronización automática | Verificado | Envío al reconectar con la app activa, sin pulsar reintento. |
| 10. Confirmación real | Verificado | Acuse del receptor y estado visible Sincronización confirmada. |
| 11. Escritura comprobada en el receptor | Verificado | Consulta independiente de las filas persistidas en SQLite y vista web local del receptor. |
| 12. Falla del receptor con red disponible | Verificado | El receptor se detuvo. El teléfono siguió En línea, con un pendiente y aviso de reintento. |
| 13. Recuperación y reintento automático | Verificado | Honda Civic AP4 Reintento llegó tras volver a iniciar el proceso receptor. |
| 14. Prevención de duplicados | Verificado | La repetición de una solicitud real devolvió HTTP 200 con el mismo acuse y el inventario se mantuvo igual. Prueba automatizada de datos y conflictos. |
| 15. Persistencia tras reiniciar el receptor | Verificado | SQLite conservó los acuses y filas originales al reiniciar con el mismo archivo. |
| 16. Migración y registros anteriores | Verificado | Exportación anterior y posterior a instalar 1.4.0 en el mismo paquete. 21 entradas idénticas, incluido `data.json`, 10 fotos y 10 adjuntos. |
| 17. Temas claro y oscuro | Verificado | Recorrido Playwright de AP4 en ambos temas y capturas Android. |
| 18. Accesibilidad | Verificado para el alcance automatizado | Axe sin infracciones detectadas en teléfono y tableta, en ambos temas. Sin nueva prueba con lector físico. |
| 19. Adaptación a tableta | Verificado | Playwright a 1280 × 800 y captura Android en formato horizontal. |
| 20. Regresión de funcionalidades anteriores | Parcial | Regresión nativa de los módulos de datos, medios, gestos, menús, accesibilidad, avisos y permisos. Queda abierto el envío y recepción de una ficha con otro Android y la transcripción real en esta revisión. Consulta `REGRESION_NATIVA.md`. |

## Resultados de compilación y regresión

- Referencia 1.3.1 con Node 24.22.3. TypeScript y ESLint correctos, 15 unitarias, 20 Playwright y Gradle de referencia exitoso tras habilitar las descargas.
- Cierre 1.4.0. TypeScript, ESLint y Angular de producción correctos, 17 unitarias TypeScript, 1 JVM, 22 Playwright y 2 pruebas instrumentadas en el APK final. Gradle generó APK debug y release y Android Lint informó cero incidencias.
- El APK firmado de entrega coincide por SHA-256 con el extraído del emulador. Se compararon 64 archivos web con Angular y 66 con los activos de Capacitor. La etiqueta pública 1.3.1 y los ZIP académicos AP3 conservaron sus huellas.

## Alcance académico

- La estructura local preparada cubre `/detector_red`, `/modo_offline` y `/documentacion`. El diagrama, las capturas, la lectura del código y los cuatro párrafos de arquitectura se incluyen en el ZIP. El enlace público a esta edición queda condicionado a la revisión y publicación autorizada. El video individual se graba personalmente.
- AT4 tiene contenido técnico para Wi‑Fi de infraestructura, Bluetooth/BLE, NFC y 5G, más la elección para GarageTitan. La diagramación en Figma y el PDF de una página son pasos posteriores. La autoevaluación Moodle es personal.
- No se localizaron la guía `Guia_Conectividad_Ionic.pdf` ni las capturas oficiales en los archivos accesibles de esta sesión. Se usaron las condiciones explícitas de la autorización. La aceptación y nota oficiales siguen a cargo de UAPA.

## Incidencias y límites

La primera compilación de referencia con Gradle sin conexión falló por falta de caché y se repitió con acceso a los repositorios de dependencias. Las primeras regresiones expusieron el contraste de los nuevos indicadores y la comparación de revisiones al refrescar. Se corrigieron sus causas y se conservaron los registros. El gesto de refresco tuvo una ejecución intermitente posterior y pasó cuatro repeticiones aisladas. Una primera instrumentación devolvió `Activity has been destroyed already`. La repetición controlada pasó dos comprobaciones. Angular advierte por módulos CommonJS `pako` y `localforage`; las compilaciones finalizaron. La sincronización está validada en emulador API 37 y durante el primer plano. La compatibilidad en Android físico o API 24 y el trabajo automático con el proceso terminado quedan fuera de esta evidencia.

Consulta [cómo reproducir](REPRODUCIR.md), [las decisiones de arquitectura](ARQUITECTURA.md) y [el contenido AT4](AT4_CONTENIDO.md).

## Revisión de archivos · 29 de noviembre de 2026

El ZIP académico original pasó la lectura íntegra de sus 38 archivos. Sus 11 imágenes son idénticas a las evidencias originales de Android y Edge. Se cotejaron todos los fragmentos con la etiqueta local y 153 archivos del ZIP de fuentes con Git. La revisión de cierre se empaqueta aparte con las pruebas del nuevo ensayo, el inventario y los pasos actualizados. La rama y la etiqueta AP4 siguen locales.
