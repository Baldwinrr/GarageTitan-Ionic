# GarageTitan Ionic Evolución 1.3.1

La auditoría de la versión 1.3.0 produjo el parche estable 1.3.1. Rama `estable/evolucion-1.3.1`, identificador Android `com.garagetitan.ionic.evolution`. Se mantuvo la compatibilidad de datos y se conservó la revisión 1.3.0 en Git mediante una etiqueta local. El respaldo de código se identifica por la rama [estable/evolucion-1.3.1](https://github.com/Baldwinrr/GarageTitan-Ionic/tree/estable/evolucion-1.3.1) y la etiqueta `v1.3.1`. El `main` público y el tag `v1.2.0` de AP3 siguen en sus referencias originales.

## Funciones disponibles

| Pantalla | Funciones |
|---|---|
| Inicio | Vehículo principal y foto, odómetro, gastos del mes, servicios y avisos con accesos al registro correspondiente. |
| Mi garaje | Datos completos, edición, historial, portada, archivo y reactivación, eliminación confirmada, menú de pulsación larga y compartir ficha. |
| Servicios | Historial y filtros por vehículo, categoría, búsqueda, fechas y orden. Registro, edición, adjuntos, próxima fecha o km, dictado, carrusel por movimiento, refresco y eliminación por deslizamiento. |
| Combustible | Registros de tanque lleno y carga parcial, estación, litros, coste y kilometraje. |
| Gastos y consumo | Períodos, distribución, barras mensuales, categorías, consumo L/100 km y coste por km entre lecturas comparables. |
| Planes y documentos | Intervalos y próxima intervención, vencimientos, avisos agrupados y adjuntos PDF y de imagen. |
| Galería | Fotografía por vehículo, selección de portada, cámara Android y visor con pinch y controles manuales. |
| Configuración | Sistema/claro/oscuro, avisos Android, PDF de historial, ZIP, restauración con confirmación, créditos y catálogo ficticio optativo. |
| GarageTitan Connect | Ficha breve, verificación nativa de compatibilidad y permisos Wi-Fi Direct. El recorrido con un segundo equipo queda pendiente. |
| Perfil académico, Lenguajes y Definiciones | Pestañas y acordeones existentes. Menú lateral en teléfono y Split Pane en vista ancha. |

Consulta [la matriz](MASTER_ROADMAP.md), [la arquitectura](docs/evolucion/TECNOLOGIA.md) y [las instrucciones de apertura](docs/evolucion/INICIO.md). `python3 tools/progress-evolution.py` calcula las métricas sobre la matriz y comprueba la existencia de evidencias de los controles aprobados.

## Resultado verificable

### Emuladores locales · 26 de noviembre de 2026

Se verificó Ionic Evolución 1.3.1 (`versionCode` 5) en `GarageTitan_AP3_API37`, `GarageTitan_AP3_Tablet_API37` y `GarageTitan - Celular de desarrollo`. En los tres, el APK instalado coincidió con `output/SHA256SUMS-1.3.1.txt` y el acceso fijado en el inicio de Android abrió la aplicación. En la tableta horizontal, el menú permaneció visible al alternar entre Servicios y Combustible.

Se cargó el catálogo de presentación de Evolución en los dos perfiles AP3 y se conservó el catálogo existente del celular de desarrollo. Se retiraron Ionic 1.2.0 de los perfiles AP3 y Kotlin 1.3.0 del celular de desarrollo. Los APK académicos se conservan en sus entregas. Antes de desinstalar, se comprobó la lectura de los respaldos de datos locales en `~/Library/Application Support/GarageTitan/`. Los accesos de preparación incluidos en la entrega histórica de AP3 siguen asociados a Ionic 1.2.0.

Se retiró el servicio temporal de macOS que relanzaba el celular de desarrollo al detenerlo. Para iniciar y detener los emuladores se usa Device Manager. La tecla de encendido de Android se comprobó por ADB en ambos celulares. Apagó y volvió a encender la pantalla con el emulador en ejecución.

Se reprodujeron tarjetas duplicadas y franjas al desplazar Inicio en `GarageTitan_AP3_API37` con SwiftShader. Cambiar `hw.gpu.mode` a `host` eliminó el defecto en el mismo perfil con el mismo APK 1.3.1. Después de un arranque usando el ajuste guardado, SurfaceFlinger identificó Apple M4 y se comprobaron el desplazamiento de Inicio y la navegación a Servicios y de regreso. Las capturas del antes y el después están en `evidence/ap3-render-local/`.

Antes de grabar AP3 se cotejaron tres o más componentes elegibles en cada pantalla (Mi garaje y Servicios 4, Galería 3). En el APK 1.3.1 instalado en `GarageTitan_AP3_API37` se observaron la pulsación larga sobre Toyota RAV4 Hybrid 2019, el refresco de Servicios, el deslizamiento con borrado confirmado de Cambio de aceite y filtro (13 a 12), y dos contactos Android en Tablero y consola del RAV4 (100 %, 258 %, 100 %). Se restauró el respaldo local, se comprobaron los 13 servicios y se dejó abierto únicamente el teléfono en Mi garaje. Las capturas de esta ronda están en `evidence/ap3-evolucion-131-local/`. El ZIP académico histórico, sus capturas, el APK original y la etiqueta `v1.2.0` conservan su correspondencia. El APK instalado y el ZIP fuente de Evolución corresponden a `v1.3.1`, verificado contra sus huellas y la rama pública.

El ZIP académico de Evolución 1.3.1 quedó en `output/AP3_1.3.1/AP3_Rodriguez_Baldwin.zip` (SHA-256 `a102370f81fbb70ecacd2940f06c5cbf88be7b2f13f4e52354959f603b7b37ea`). Contiene las tres carpetas, el enlace a la etiqueta pública comprobada sin credenciales y 14 capturas originales. Las vistas de Split Pane se capturaron con el APK instalado en un formato temporal de tableta en Android, y se restauró el perfil de teléfono. Se verificó la correspondencia del código con la etiqueta, el APK instalado con el APK local y el SHA-256 del ZIP AP3 1.2.0 con su inventario histórico. El video individual queda pendiente.

### Matriz de cierre

| Indicador | Criterios cerrados | Porcentaje |
|---|---:|---:|
| Progreso global verificable | 44/47 | 93,6 % |
| Implementación funcional | 23/23 | 100 % |
| Paridad funcional verificada | 22/23 | 95,7 % |
| Validación | 12/14 | 85,7 % |
| Diseño y UX | 7/7 | 100 % |
| Conservación académica | 3/3 | 100 % |

Se calcula con `python3 tools/progress-evolution.py`. Los criterios de API 24 y voz integrada se incorporaron a la validación y permanecen parciales. Conservación académica califica las entregas preservadas y sus regresiones.

## Comprobaciones de la entrega

- 15 pruebas unitarias TypeScript, una JVM, tres comprobaciones instrumentadas Android y 20 recorridos Playwright. Lint informó cero incidencias en debug y release. Pruebas ejecutadas en API 37 y comprobación de arranque en API 24 oficial ARM64.
- El APK de entrega se compiló como release, sin depuración, y se firmó con la clave local de pruebas para poder actualizar 1.3.0 en este Mac. Se instaló y verificó por SHA-256. Los 63 archivos del paquete web coinciden con la compilación Angular.
- Se guardó y abrió el PDF generado en Android. La prueba larga produjo 35 servicios en cinco páginas. Se confirmó restauración ZIP en SAF, cancelación, rechazo por integridad y persistencia de datos tras reinstalación.
- Se verificaron los cuatro gestos, cámara virtual, acelerómetro, notificación programada, dictado en español dominicano, accesibilidad y vista ancha 1280 × 800 CSS. Los datos existentes se conservaron al actualizar la aplicación. El catálogo para instalaciones vacías ofrece diez fichas PDF ficticias adicionales.
- Tamaño inicial de Angular de 870,07 a 845,48 kB. Mediana de actividad en el mismo AVD de 429 ms (1.3.0 debug) a 416 ms (1.3.1 debug), cinco arranques por compilación. La versión release registró 145 ms en cinco arranques, medida de actividad con configuración diferente.
- El AVD API 24 con WebView 52.0.2743.100 instala y abre la actividad hasta el mensaje de actualización del motor. Los módulos completos se comprobaron en API 37.
- Quedan Wi-Fi Direct con un equipo par, modelo integrado de voz, WebView compatible en API 24, Drive autenticado y pruebas físicas. El registro de TalkBack conserva señal de salida sin evaluación de inteligibilidad.
- Las verificaciones de integridad de código Kotlin, entregas anteriores, APK y ambos emuladores AP3 se guardan en `evidence/auditoria-131/`.

Consulta [la auditoría final](docs/evolucion/AUDITORIA_FINAL.md), [la matriz de cierre](MASTER_ROADMAP.md) y [cómo abrir esta edición](docs/evolucion/INICIO.md).

Los artefactos locales se identifican en `output/SHA256SUMS-1.3.1.txt`. El repositorio contiene fuentes y catálogo ficticio, excluyendo capturas de esta auditoría, archivos exportados y material de firma.

## Evolución 1.4.0 · AP4, 28 de noviembre de 2026

La rama local `desarrollo/ap4-1.4.0` se creó desde `v1.3.1`. Se incorporaron Capacitor Network 8.0.1, Ionic Storage 4.0.0 con el controlador transaccional de IndexedDB, y el receptor local SQLite. La aplicación mantiene el mismo identificador Android y usa `versionCode` 6. Las altas ficticias de laboratorio se habilitan en Configuración. Los registros anteriores y las demás operaciones permanecen locales.

Android API 37 conservó el catálogo al actualizar. Se cotejaron 21 entradas idénticas en dos respaldos, con 10 vehículos, 13 servicios, 10 fotografías y 10 adjuntos. En modo avión se guardaron dos altas y su cola persistió tras cerrar el proceso. La reconexión dejó cero pendientes después de un acuse real. También se verificaron el fallo con red activa, la recuperación, el reinicio de SQLite y el reenvío sin duplicados. Las capturas y registros están en `evidence/ap4/`.

La [auditoría AP4](docs/ap4/AUDITORIA.md) y la [matriz de Semana 4](docs/ap4/MATRIZ.md) conservan las limitaciones. Los archivos entregables locales se guardan en `output/AP4_1.4.0/`. Quedan pendientes publicación autorizada, video individual, composición posterior de AT4 en Figma y autoevaluación Moodle.

### Auditoría AP4 · 29 de noviembre de 2026

El APK firmado, el ZIP fuente etiquetado y el ZIP académico original se verificaron por SHA-256. El cierre documental queda en `output/AP4_1.4.0_CIERRE/`. Las capturas 01–10 son de Android y la 11 corresponde a Edge con el receptor SQLite. El ensayo adicional usó Hyundai Tucson 2021 y Cambio de filtro de aire. La cola pasó de 1 a 0 por reconexión y una consulta independiente confirmó una sola fila vinculada en SQLite.

El resultado conserva 19/19 de implementación, 19/20 de validación, 7/7 de diseño, 4/4 de documentación y 57/60 global de la fase. El cumplimiento académico combinado queda en 3/7. V20 avanzó con la [regresión nativa](docs/ap4/REGRESION_NATIVA.md) y sigue parcial hasta completar la transferencia Connect entre equipos y la transcripción real. La publicación se mantiene en espera de autorización explícita. El video, el PDF visual AT4 y la autoevaluación siguen pendientes.

La grabación usa el usuario Android secundario **GarageTitan** (ID 10) del celular de desarrollo. Se cargó un catálogo ficticio y el receptor persistió el Hyundai Tucson 2021 de 69 400 km con cero mantenimientos. Los datos del propietario y los AVD de AP3 permanecen separados. Las instrucciones están en [Reproducir AP4](docs/ap4/REPRODUCIR.md).


### Publicación definitiva de Semana 4 · 29 de noviembre de 2026

La etiqueta pública [v1.4.0](https://github.com/Baldwinrr/GarageTitan-Ionic/tree/v1.4.0) identifica `d00b7ff7b81fc4c507c346466709640a0f4a0b00`. El indicador usa verde vivo `#008f47` y rojo vivo `#e1263c` en ambos temas. El APK firmado definitivo usa ese código y tiene SHA-256 `13e69b262c98460c33079ac3f1041ca2f174b5808a255145b0f942e2a82f60dd`. La [rama AP4](https://github.com/Baldwinrr/GarageTitan-Ionic/tree/desarrollo/ap4-1.4.0) contiene documentación y capturas. La etiqueta candidata anterior quedó archivada localmente y las etiquetas y entregas previas se conservaron.

El laboratorio en Android API 37 verificó el modo avión, la persistencia del mantenimiento y la recepción de una sola fila en SQLite con el APK definitivo. Para la grabación se usa el usuario secundario GarageTitan, ID 10, con un Hyundai Tucson 2021 ficticio de 69 400 km y el receptor inicial en 1 vehículo y 0 mantenimientos. El episodio de lectura de un valor grande y su preservación se detallan en la [auditoría final](docs/ap4/AUDITORIA_FINAL_AP4.md). Los nueve archivos de Semana 4 están en `output/SEMANA_4_FINAL/`.

Implementación 19/19, validación AP4 19/19, diseño 7/7 y documentación AP4 4/4. La validación general conserva 19/20. Cumplimiento académico 4/7 y avance general 58/61. Quedan pendientes el video, el PDF AT4 y Moodle.

### Revisión visual local del celular de desarrollo · 29 de noviembre de 2026

Se reprodujeron franjas sobre las tarjetas y recortes de la portada de Inicio en `Medium_Phone_API_37.0`. Aparecieron en las capturas internas de Android con ANGLE sobre Vulkan, incluso al dejar la pantalla quieta. El mismo APK firmado 1.4.0 y el mismo garaje local se reabrieron con `-gpu host -feature -Vulkan`. SurfaceFlinger informó OpenGL sobre Apple M4 y los tres recorridos de desplazamiento conservaron la portada, el título y las tarjetas completas. Se revisaron las 11 pantallas principales en claro y oscuro, el menú, el formulario de edición y el visor. También pasaron las dos pruebas Playwright AP4 de teléfono y tableta. La revisión conserva capturas de ambos renderizadores y los registros en `evidence/ap4/revision-visual/`.

El acceso local `output/Abrir GarageTitan con gráficos estables.command` vuelve a abrir este celular con la configuración verificada. Mantiene el usuario activo cuando el dispositivo ya está conectado y admite `--grabacion` para abrir el usuario secundario AP4. El acceso es independiente del APK, de los perfiles académicos anteriores y de la publicación.

### Grabación AP4 · verificación con formulario completo

El celular estaba en el usuario propietario (ID 0), que contiene el Tucson 2019. El perfil definitivo de grabación es GarageTitan (ID 10), con un único Hyundai Tucson 2021 de 69,400 km. El APK instalado coincide con el firmado y publicado 1.4.0. Se rellenaron y verificaron los diez campos, incluido el kilometraje, con el modo avión real. El registro y su pendiente sobrevivieron al cierre. La reconexión produjo una única escritura SQLite en una copia del receptor de ensayo. Se retiró el servicio de prueba del usuario 10 y se repuso el enlace al receptor de grabación. La respuesta del receptor original quedó idéntica antes y después, con un vehículo y cero mantenimientos. Evidencia en `evidence/ap4/ensayo-formulario-completo/`.

La guía local actualizada está en `output/Guía AP4 - Grabación verificada.md`. Presenta los separadores de miles y distingue las teclas requeridas por el APK publicado.

La vista de grabación del receptor se abre en Edge en la URL exacta `http://127.0.0.1:4384/`. Se reprodujo HTTP 403 cuando el enlace añadió `?utm_source=chatgpt.com`. La recarga con ⌘R conservó el estado inicial visible. Con un SQLite aislado, Edge mostró el mantenimiento recién recibido después de recargar. La respuesta del receptor de grabación se conservó byte por byte. Evidencia en `evidence/ap4/receptor-edge/`.

### Limpieza de almacenamiento local · 29 de noviembre de 2026

El espacio libre pasó de 14,56 a 27,50 GB. Se eliminaron un AVD archivado de QA, la instantánea antigua de arranque del celular de desarrollo, el perfil temporal de Edge del laboratorio y archivos regenerables de compilación y pruebas. El celular de desarrollo quedó configurado para arranque en frío.

Se conservaron los dos AVD de AP3, el celular de desarrollo, la imagen compartida de Android API 37, los APK, las fuentes, las entregas académicas y los datos de cada perfil. Se cotejaron 235 huellas SHA-256, el APK de AP4 abrió en el usuario 10 y la respuesta SQLite del receptor fue idéntica antes y después de la limpieza, con un vehículo y un mantenimiento. Los tres emuladores quedaron cerrados. Los comprobantes locales están en `evidence/ap4/limpieza/`.

## GarageTitan Ionic Evolución 1.5.0 · Tarea 5, 5 de diciembre de 2026

Rama local `desarrollo/tarea5-1.5.0`. APK Android 1.5.0, código 7, firmado con el certificado de AP4. El código de aplicación verificado corresponde a `e33c415`. El último estado, las instrucciones y las pruebas se detallan en [la auditoría](docs/tarea5/AUDITORIA_TAREA5.md) y [la matriz de Unidad V](docs/tarea5/MATRIZ_TAREA5.md). La etiqueta pública `v1.4.0` y las entregas previas se cotejaron y se conservaron.

Connect mantiene la identidad al reenviar la ficha. En dos AVD API 37 se verificaron tres transferencias independientes, acuse y reapertura, duplicado, rechazo, desmontaje, corte, revocación y reenvío después de guardar con el emisor pausado. Se aprobaron 19 unitarias TypeScript, 1 JVM, 22 Playwright y 5 instrumentadas, con Lint limpio en ambos tipos de compilación.

Implementación **9/9**, validación comparable **14/15**, diseño y UX **6/7**, documentación **6/7**, cumplimiento académico **7/10** y avance **42/48**. La matriz ampliada registra **25/26** con accesibilidad parcial. Quedan la comprobación audiovisual de TalkBack, la observación de las ventanas en OBS, la validación física complementaria, el material oficial de la consigna y el Word y video del participante. Entregables en `output/TAREA_5_1.5.0/`; evidencia original en `evidence/tarea5/`.

### Publicación y revisión independiente de Unidad V

El cierre de publicación identifica el APK y el ZIP fuente por sus SHA‑256. La etiqueta `v1.5.0` apunta al código productivo auditado y la rama `desarrollo/tarea5-1.5.0` incorpora documentación y una selección de 14 PNG originales. Los 129 PNG quedan disponibles en el respaldo local. Consulta [los enlaces](docs/tarea5/ENLACES_DEFINITIVOS.txt) y [el inventario](docs/tarea5/INVENTARIO_EVIDENCIAS.md). El paquete local `output/TAREA_5_1.5.0_REVISION.zip` reúne los insumos para la auditoría independiente.

El acceso público a rama y etiqueta se verificó sin credenciales. El paquete de revisión pasó la comprobación de estructura ZIP y de las huellas de sus archivos. Se comprobó en Android que los dos perfiles de Tarea 5 ejecutan el APK firmado en **Mi garaje**, con el Mazda CX-5 2020 de 42,600 km en el emisor y el receptor vacío. Ambos conservan Wi-Fi habilitado, permisos concedidos y ningún grupo activo. Las capturas y el registro se guardaron localmente en `evidence/tarea5/publicacion/`.
