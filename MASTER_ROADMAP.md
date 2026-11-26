# GarageTitan Ionic Evolución 1.3.0 — matriz de cierre

La [auditoría anterior a los cambios](docs/evolucion/AUDITORIA_INICIAL.md) fija los identificadores P01–P23. Esta matriz asigna un punto por control completo. Los controles parciales se mantienen en el denominador y aportan cero puntos. La paridad funcional usa P. La implementación usa la columna de código de P. La validación, el diseño y la conservación académica usan V, D y A respectivamente. El global reúne los cuatro grupos sin ponderaciones adicionales.

| ID | Criterio | Implementado | Cierre verificable | Evidencia relativa a la raíz |
|---|---|---|---|---|
| P01 | Inicio, indicadores, selección persistente y alertas enlazadas | Sí | Completo | evidence/android-recorrido.log, evidence/web-results.json |
| P02 | Ficha de vehículo completa, edición, foto de portada y principal | Sí | Completo | evidence/web-results.json, evidence/android/04-long-press.png |
| P03 | Archivo, reactivación, borrado confirmado y relaciones | Sí | Completo | evidence/web-results.json, src/app/workspace/validation.ts |
| P04 | Mantenimiento completo con alta, edición, eliminación y revisión | Sí | Completo | evidence/web-results.json, evidence/android-recorrido.log |
| P05 | Historial por vehículo, filtro, búsqueda, orden e importe | Sí | Completo | evidence/web-results.json |
| P06 | Registro de combustible con litros, importe y odómetro | Sí | Completo | evidence/web-results.json, evidence/android-recorrido.log |
| P07 | Rendimiento de cargas llenas y parciales | Sí | Completo | evidence/unit.log, evidence/android-recorrido.log |
| P08 | Gastos por período y categoría, gráficos y coste real por km | Sí | Completo | evidence/unit.log, evidence/android/03-gastos.png, evidence/web-results.json |
| P09 | Planes ajustables por fecha, kilometraje y último servicio | Sí | Completo | evidence/unit.log, evidence/web-results.json, evidence/android-tablet.log |
| P10 | Planificador Android y notificación agrupada | Sí | Completo | evidence/android-reminders.log, evidence/android/14-notificacion-android.png |
| P11 | Documentos, fechas, vencimientos, tipos y búsqueda | Sí | Completo | evidence/web-results.json, evidence/android-recorrido.log |
| P12 | Adjuntos privados, validación, propietario, apertura/exportación | Sí | Completo | evidence/web-results.json, src/app/workspace/attachments.ts |
| P13 | Galería, portada, zoom y catálogo persistente | Sí | Completo | evidence/android-recorrido.log, evidence/android/07-pinch.png |
| P14 | PDF paginado de servicio por vehículo generado desde registros | Sí | Completo | evidence/android-saf.log, evidence/web-results.json, evidence/android/garage-evolucion-historial.pdf |
| P15 | Copia ZIP, restauración, cancelación y rechazo de corrupción | Sí | Completo | evidence/web-results.json, evidence/android-saf.log |
| P16 | Apertura y exportación con SAF a destino local, API de compartir | Sí | Completo | evidence/android-saf.log, evidence/android/10-saf-confirmacion.png |
| P17 | Dictado Android regional, revisión y llenado del borrador | Sí | Completo | evidence/android-voice-input.log, evidence/unit.log, evidence/android/16-transcripcion-android.png |
| P18 | Cámara de Android, guardado, persistencia y retirada de captura | Sí | Completo | evidence/android-camera.log, evidence/android/12-camara-guardada.png |
| P19 | Acelerómetro en historial, calibración y navegación de respaldo | Sí | Completo | evidence/android-recorrido.log, evidence/android/06-acelerometro.png |
| P20 | Temas, preferencia primaria, avisos y configuración | Sí | Completo | evidence/web-results.json, evidence/android-reminders.log |
| P21 | Persistencia transaccional, límites y migración v1 | Sí | Completo | evidence/web-results.json, evidence/unit.log |
| P22 | Accesibilidad de pantallas y navegación en Android y navegador | Sí | Completo | evidence/android-accesibilidad.log, evidence/web-results.json |
| P23 | Wi-Fi Direct con envío y recepción de una ficha entre dos equipos | Sí | Parcial | evidence/android-connect.log, evidence/unit.log |
| V01 | TypeScript y ESLint aprobados | — | Completo | evidence/typecheck.log, evidence/eslint.log |
| V02 | Suite de reglas y pruebas unitarias Android | — | Completo | evidence/unit.log, evidence/gradle-unit.json |
| V03 | Playwright integral con errores de consola, medios y conservación AP3 | — | Completo | evidence/playwright.log, evidence/web-results.json |
| V04 | Compilación de producción, Android debug y release, Lint | — | Completo | evidence/angular-build.log, evidence/gradle.log, evidence/android-lint.txt |
| V05 | APK firmado, identidad, instalación exacta y web compilada idéntica | — | Completo | evidence/apk-firma-y-version.log, evidence/apk-activos-verificados.json, evidence/android-apk-instalado.log |
| V06 | Flujo de Android móvil con persistencia y 4 gestos | — | Completo | evidence/android-recorrido.log |
| V07 | SAF, cámara, reconocimiento y aviso de Android con pruebas observadas | — | Completo | evidence/android-saf.log, evidence/android-camera.log, evidence/android-voice-input.log, evidence/android-reminders.log |
| V08 | Pantalla ancha Android y tableta Playwright con panel persistente | — | Completo | evidence/android-tablet.log, evidence/web-results.json |
| V09 | Rendimiento de arranque y lectura de controles accesibles | — | Completo | evidence/android-arranque.json, evidence/android-accesibilidad.log |
| V10 | Ficha Connect, permisos, serialización y barrera de envío | — | Completo | evidence/android-connect.log, evidence/unit.log, evidence/web-results.json |
| D01 | Identidad preservada y panel jerarquizado | — | Completo | evidence/android/01-inicio.png, evidence/android/02-combustible.png |
| D02 | Claro y oscuro, contraste revisado con Axe | — | Completo | evidence/android/08-inicio-oscuro.png, evidence/web-results.json |
| D03 | Formularios, estados vacíos, confirmaciones y recuperación | — | Completo | evidence/web-results.json, evidence/android/10-saf-confirmacion.png |
| D04 | Teclado, foco, etiquetas y ampliación al 200 % en Chromium | — | Completo | evidence/web-results.json, evidence/fuente-200.png |
| D05 | Menú adaptable y Split Pane que permanece al navegar | — | Completo | evidence/android/15-tableta-planes.png, evidence/web-results.json |
| D06 | Alternativas táctiles y no gestuales al refresco, zoom y sensor | — | Completo | evidence/android-recorrido.log, evidence/web-results.json |
| A01 | Perfil, cinco lenguajes y cinco acordeones preservados | — | Completo | evidence/web-results.json |
| A02 | APK, datos, evidencias, código y entregas académicas anteriores preservados | — | Completo | evidence/protegidos-verificacion.json |
| A03 | Rama separada, nuevo identificador y publicación anterior intacta | — | Completo | evidence/github-refs.log, evidence/apk-firma-y-version.log |

## Validaciones externas pendientes

- Cámara, voz, calibración y háptica en un Android físico. Los eventos del emulador aportan evidencia de integración. No acreditan un dispositivo físico.
- Transferencia Wi-Fi Direct entre dos dispositivos compatibles. Se conservó el contrato de envío y se comprobó el permiso nativo de proximidad. El entorno y la instrucción de usar un solo emulador no permiten validar un interlocutor.
- Reconocimiento integrado sin conexión: la sesión de prueba dejó de consumir audio virtual y no produjo una transcripción. El proveedor Android en es-DO sí completó transcripción y borrador.
- Selección y escritura en Google Drive con una cuenta configurada en un entorno aislado. El selector local y sus cancelaciones sí se comprobaron. No se usó la cuenta de los AVD de AP3.
- Comportamiento en el mínimo declarado API 24, con una imagen y WebView adecuados. La imagen disponible para esta rama es API 37.
