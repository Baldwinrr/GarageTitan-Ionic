# GarageTitan Ionic Evolución 1.3.1 — matriz de cierre

La [auditoría anterior a los cambios](docs/evolucion/AUDITORIA_INICIAL.md) fija los identificadores P01–P23. Esta matriz asigna un punto por control completo. Los controles parciales se mantienen en el denominador y aportan cero puntos. La paridad funcional usa P. La implementación usa la columna de código de P. La validación, el diseño y la conservación académica usan V, D y A respectivamente. El global reúne los cuatro grupos sin ponderaciones adicionales. El tag local `v1.3.0` conserva la matriz anterior (41/42 global). Esta auditoría añade V11–V14 y D07. API 24 y dictado integrado permanecen en el denominador porque se intentaron con las herramientas disponibles.

| ID | Criterio | Implementado | Cierre verificable | Evidencia relativa a la raíz |
|---|---|---|---|---|
| P01 | Inicio, indicadores, selección persistente y alertas enlazadas | Sí | Completo | evidence/auditoria-131/android-recorrido.log, evidence/auditoria-131/web-results.json |
| P02 | Ficha de vehículo completa, edición, foto de portada y principal | Sí | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/android/04-long-press.png |
| P03 | Archivo, reactivación, borrado confirmado y relaciones | Sí | Completo | evidence/auditoria-131/web-results.json, src/app/workspace/validation.ts |
| P04 | Mantenimiento completo con alta, edición, eliminación y revisión | Sí | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/android-recorrido.log |
| P05 | Historial por vehículo, filtro, búsqueda, orden e importe | Sí | Completo | evidence/auditoria-131/web-results.json |
| P06 | Registro de combustible con litros, importe y odómetro | Sí | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/android-recorrido.log |
| P07 | Rendimiento de cargas llenas y parciales | Sí | Completo | evidence/auditoria-131/unit.log, evidence/auditoria-131/android-recorrido.log |
| P08 | Gastos por período y categoría, gráficos y coste real por km | Sí | Completo | evidence/auditoria-131/unit.log, evidence/auditoria-131/android/03-gastos.png, evidence/auditoria-131/web-results.json |
| P09 | Planes ajustables por fecha, kilometraje y último servicio | Sí | Completo | evidence/auditoria-131/unit.log, evidence/auditoria-131/web-results.json, evidence/auditoria-131/android-tablet.log |
| P10 | Planificador Android y notificación agrupada | Sí | Completo | evidence/auditoria-131/android-reminders.log, evidence/auditoria-131/android/14-notificacion-android.png |
| P11 | Documentos, fechas, vencimientos, tipos y búsqueda | Sí | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/android-recorrido.log |
| P12 | Adjuntos privados, validación, propietario, apertura/exportación | Sí | Completo | evidence/auditoria-131/web-results.json, src/app/workspace/attachments.ts |
| P13 | Galería, portada, zoom y catálogo persistente | Sí | Completo | evidence/auditoria-131/android-recorrido.log, evidence/auditoria-131/android/07-pinch.png |
| P14 | PDF paginado de servicio por vehículo generado desde registros | Sí | Completo | evidence/auditoria-131/android-saf.log, evidence/auditoria-131/web-results.json, evidence/auditoria-131/android/garage-evolucion-historial.pdf |
| P15 | Copia ZIP, restauración, cancelación y rechazo de corrupción | Sí | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/android-saf.log |
| P16 | Apertura y exportación con SAF a destino local, API de compartir | Sí | Completo | evidence/auditoria-131/android-saf.log, evidence/auditoria-131/android/10-saf-confirmacion.png |
| P17 | Dictado Android regional, revisión y llenado del borrador | Sí | Completo | evidence/auditoria-131/android-voice-input.log, evidence/auditoria-131/unit.log, evidence/auditoria-131/android/16-transcripcion-android.png |
| P18 | Cámara de Android, guardado, persistencia y retirada de captura | Sí | Completo | evidence/auditoria-131/android-camera.log, evidence/auditoria-131/android/12-camara-guardada.png |
| P19 | Acelerómetro en historial, calibración y navegación de respaldo | Sí | Completo | evidence/auditoria-131/android-recorrido.log, evidence/auditoria-131/android/06-acelerometro.png |
| P20 | Temas, preferencia primaria, avisos y configuración | Sí | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/android-reminders.log |
| P21 | Persistencia transaccional, límites y migración v1 | Sí | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/unit.log |
| P22 | Accesibilidad de pantallas y navegación en Android y navegador | Sí | Completo | evidence/auditoria-131/android-accesibilidad.log, evidence/auditoria-131/web-results.json |
| P23 | Wi-Fi Direct con envío y recepción de una ficha entre dos equipos | Sí | Parcial | evidence/auditoria-131/android-connect.log, evidence/auditoria-131/unit.log |
| V01 | TypeScript y ESLint aprobados | — | Completo | evidence/auditoria-131/typecheck.log, evidence/auditoria-131/eslint.log |
| V02 | Suite de reglas y pruebas unitarias Android | — | Completo | evidence/auditoria-131/unit.log, evidence/auditoria-131/android-instrumentacion.log |
| V03 | Playwright integral con errores de consola, medios y conservación AP3 | — | Completo | evidence/auditoria-131/playwright.log, evidence/auditoria-131/web-results.json |
| V04 | Compilación de producción, Android debug y release, Lint | — | Completo | evidence/auditoria-131/angular-build.log, evidence/auditoria-131/gradle.log, evidence/auditoria-131/android-lint.txt |
| V05 | APK firmado, identidad, instalación exacta y web compilada idéntica | — | Completo | evidence/auditoria-131/apk-firma-y-version.log, evidence/auditoria-131/apk-activos-verificados.json, evidence/auditoria-131/android-release-install.log |
| V06 | Flujo de Android móvil con persistencia y 4 gestos | — | Completo | evidence/auditoria-131/android-recorrido.log |
| V07 | SAF, cámara, reconocimiento y aviso de Android con pruebas observadas | — | Completo | evidence/auditoria-131/android-saf.log, evidence/auditoria-131/android-camera.log, evidence/auditoria-131/android-voice-input.log, evidence/auditoria-131/android-reminders.log |
| V08 | Pantalla ancha Android y tableta Playwright con panel persistente | — | Completo | evidence/auditoria-131/android-tablet.log, evidence/auditoria-131/web-results.json |
| V09 | Rendimiento de arranque y lectura de controles accesibles | — | Completo | evidence/auditoria-131/android-arranque.json, evidence/auditoria-131/android-accesibilidad.log |
| V10 | Ficha Connect, permisos, serialización y barrera de envío | — | Completo | evidence/auditoria-131/android-connect.log, evidence/auditoria-131/unit.log, evidence/auditoria-131/web-results.json |
| V11 | Actualización 1.3.0 a 1.3.1 con registros conservados y APK de entrega instalado | — | Completo | evidence/auditoria-131/version-antes.log, evidence/auditoria-131/actualizacion-preserva-datos.log, evidence/auditoria-131/android-release-install.log |
| V12 | Ejecución de la interfaz en Android API 24 con su WebView de fábrica | — | Parcial | evidence/auditoria-131/android-api24.log, evidence/auditoria-131/android/19-api24.png |
| V13 | Transcripción integrada sin conexión del proveedor Android | — | Parcial | evidence/auditoria-131/intento-descarga-modelo.log, evidence/auditoria-131/android-voice-offline.log |
| V14 | Almacenamiento y exportaciones defensivas, dependencias y acceso a archivos | — | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/npm-audit.json, evidence/auditoria-131/android-instrumentacion.log |
| D01 | Identidad preservada y panel jerarquizado | — | Completo | evidence/auditoria-131/android/01-inicio.png, evidence/auditoria-131/android/02-combustible.png |
| D02 | Claro y oscuro, contraste revisado con Axe | — | Completo | evidence/auditoria-131/android/08-inicio-oscuro.png, evidence/auditoria-131/web-results.json |
| D03 | Formularios, estados vacíos, confirmaciones y recuperación | — | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/android/10-saf-confirmacion.png |
| D04 | Teclado, foco, etiquetas y ampliación al 200 % en Chromium | — | Completo | evidence/auditoria-131/web-results.json, evidence/auditoria-131/fuente-200.png |
| D05 | Menú adaptable y Split Pane que permanece al navegar | — | Completo | evidence/auditoria-131/android/15-tableta-planes.png, evidence/auditoria-131/web-results.json |
| D06 | Alternativas táctiles y no gestuales al refresco, zoom y sensor | — | Completo | evidence/auditoria-131/android-recorrido.log, evidence/auditoria-131/web-results.json |
| D07 | Informe PDF revisado con paginación, importe y márgenes | — | Completo | evidence/auditoria-131/android/pdf-real-1.png, evidence/auditoria-131/pdf-revision-5-paginas.png |
| A01 | Perfil, cinco lenguajes y cinco acordeones preservados | — | Completo | evidence/auditoria-131/web-results.json |
| A02 | APK, datos, evidencias, código y entregas académicas anteriores preservados | — | Completo | evidence/auditoria-131/protegidos-verificacion.json |
| A03 | Rama separada, nuevo identificador y publicación anterior intacta | — | Completo | evidence/auditoria-131/github-antes.log, evidence/auditoria-131/apk-firma-y-version.log |

## Límites y pendientes

- Wi-Fi Direct necesita dos equipos compatibles. El AVD permitió verificar ficha y solicitud de proximidad. La transferencia extremo a extremo sigue parcial en P23.
- El reconocedor del sistema en API 37 completó la transcripción con audio enviado al micrófono virtual. El proveedor integrado terminó con en-US como único modelo instalado. La solicitud de descarga de es-ES quedó sin confirmación del proveedor y el dictado sin conexión sigue parcial en V13.
- API 24 oficial ARM64 arrancó e instaló el APK. Su WebView 52.0.2743.100 de fábrica muestra la pantalla de recuperación de la app. Falta validar rutas y datos con un motor WebView compatible en API 24. V12 conserva ese resultado parcial.
- Google Drive requiere una cuenta y proveedor configurados. El selector local, la salida PDF, el ZIP y la cancelación quedaron comprobados. Los sensores, cámara, micrófono y percepción háptica en hardware físico se mantienen como pruebas externas.
- TalkBack en API 37 expuso el árbol nativo y emitió audio durante el recorrido. La inteligibilidad no se calificó.

## Evolución 1.4.0 · Semana 4

La matriz anterior conserva la auditoría de 1.3.1. En 1.4.0 se añaden el detector, el almacenamiento de AP4 y la sincronización con el receptor SQLite. Los criterios, resultados y evidencias de la nueva fase se desglosan en [Matriz AP4 y AT4](docs/ap4/MATRIZ.md) y [Auditoría AP4](docs/ap4/AUDITORIA.md).

| Indicador | Verificados | Resultado |
|---|---:|---:|
| Implementación AP4 | 19/19 | 100 % |
| Validación AP4 | 19/20 | 95,0 % |
| Diseño y UX | 7/7 | 100 % |
| Documentación AP4 | 4/4 | 100 % |
| Entregables AP4 | 3/5 | 60,0 % |
| Preparación del contenido AT4 | 5/5 | 100 % |
| Cumplimiento académico global | 3/7 | 42,9 % |
| Avance general de la fase 1.4.0 | 57/60 | 95,0 % |

Alcance verificado en Android API 37. El enlace público AP4 requiere aprobación antes de publicar la rama o etiqueta. El video, la composición visual de AT4 y la autoevaluación Moodle son tareas personales y no se cuentan como terminadas. V20 conserva estado parcial por la transferencia Connect entre dos equipos y la transcripción de esta revisión. El resto de comprobaciones de esta ronda está en [Regresión nativa AP4](docs/ap4/REGRESION_NATIVA.md). La guía y las capturas originales de la consigna no estuvieron disponibles en el conjunto revisado.


## Semana 4 · Publicación definitiva

La [matriz AP4](docs/ap4/MATRIZ.md) distingue validación específica 19/19 y regresión general 19/20. La [auditoría final](docs/ap4/AUDITORIA_FINAL_AP4.md) recoge los tres criterios técnicos de la rúbrica. V20 permanece en la evaluación general por Connect entre equipos y transcripción real.

El cierre técnico de AP4 suma 49/49. El avance general de Semana 4 suma 58/61 (95,1 %), compuesto por los 49 controles técnicos, 5/5 de investigación escrita AT4 y 4/7 académicos. El video individual, la página visual AT4 en PDF y la autoevaluación Moodle siguen pendientes. La guía de grabación está en `docs/ap4/REPRODUCIR.md` y el inventario en `docs/ap4/INVENTARIO.md`.

### Comprobación visual adicional del celular de desarrollo

Se verificó la corrección local de las franjas de Inicio con el APK firmado 1.4.0 en Android API 37. La comparación antes y después está en `evidence/ap4/revision-visual/comparacion.png`. El recorrido visual y las dos pruebas Playwright del indicador mantienen los resultados de la matriz de Semana 4. La configuración verificable se aplica mediante el acceso local de gráficos estables.

### Revalidación del ensayo AP4

Los diez campos del servicio se comprobaron en el APK publicado 1.4.0 y en el usuario aislado de grabación. La prueba llevó la cola de uno a cero y verificó una fila en SQLite de ensayo. El receptor definitivo y el perfil se restablecieron sin afectar los datos de los otros usuarios. La matriz de Semana 4 conserva sus numeradores y denominadores.

## Tarea 5 · GarageTitan Ionic Evolución 1.5.0

La [matriz de Tarea 5](docs/tarea5/MATRIZ_TAREA5.md) conserva cinco grupos y 48 puntos comparables con el diagnóstico del 4 de diciembre. Se añade el desglose de 26 controles técnicos de la intervención. Resultado **42/48 (87,5 %)**: implementación **9/9 (100 %)**, validación **14/15 (93,3 %)**, diseño y UX **6/7 (85,7 %)**, documentación **6/7 (85,7 %)** y cumplimiento académico **7/10 (70,0 %)**. El desglose técnico queda en **25/26**.

La transferencia pasó de evidencia histórica de Ionic 1.1.0 a tres pruebas independientes del APK firmado 1.5.0 en Android API 37. La revisión deja comprobadas la idempotencia tras un acuse perdido, la limpieza de grupo y la recuperación tras pérdida de Wi-Fi. Pendientes de cierre: observación de OBS, comprobación completa de TalkBack, pruebas físicas complementarias, cotejo de la consigna original y cierre académico a cargo del participante. La rama queda local para revisión.

### Publicación y paquete de revisión

La etiqueta productiva corresponde a `e33c4154dc6b01b34a38316f31d68a9753c82d6e`. La rama de documentación añade el cotejo individual de la consigna reproducida, 14 capturas originales revisadas y el inventario. La publicación y el paquete de revisión se controlan con huellas y referencias propias. El informe Word, la conclusión personal y el video se conservan como requisitos académicos pendientes.

Se publicaron y verificaron sin credenciales la rama y la etiqueta. Se comprobó la integridad del paquete de revisión y el estado inicial en los dos Android de Tarea 5. Las comprobaciones de publicación y preparación mantienen la base comparable de 48 criterios.
