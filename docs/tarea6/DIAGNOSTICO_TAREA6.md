# GarageTitan Ionic Evolución · Diagnóstico de Tarea 6

**Fecha** 10 de diciembre de 2026, República Dominicana. **Alcance** auditoría de 1.5.0 y planificación de 1.6.0. El plazo indicado en la consigna compartida es el **miércoles 16 de diciembre de 2026 a las 23:58**, hora dominicana.

## Resumen ejecutivo

La app base está publicada y cuenta con un acelerómetro nativo para la galería. **Ninguno de los seis requisitos de Tarea 6 está completo**. No hay pantalla de coordenadas, proveedor de ubicación, Leaflet, rastreo ni Haversine. La galería usa un plugin propio y el profesor requiere `@capacitor/motion`.

Propuesta **GarageTitan Location** con cuatro vistas internas y un único acceso en el menú. Implementar primero ubicación, mapa, rastreo, errores, geofencing geométrico y acelerómetro. El estacionamiento por vehículo y el giroscopio quedan como opciones posteriores.

## Línea base y herramientas

| Elemento | Dato verificado |
|---|---|
| Ruta local | `/Users/baldwinr/DESARROLLO/UAPA/Programación Dispositivos móviles/GarageTitan-Ionic-Evolucion` |
| Rama, local y remota | `desarrollo/tarea5-1.5.0`, `65424e6f852d33c4097bbf83ee1afd0b7ded4406`. |
| Versión publicada | Etiqueta `v1.5.0` en `e33c4154dc6b01b34a38316f31d68a9753c82d6e`. El diff de `src/`, `android/`, manifiestos npm y configuración de Capacitor frente a HEAD está vacío. [Repositorio público](https://github.com/Baldwinrr/GarageTitan-Ionic). [Etiqueta](https://github.com/Baldwinrr/GarageTitan-Ionic/tree/v1.5.0). |
| Cambios locales al iniciar | `CURRENT_STATE.md`, `MASTER_ROADMAP.md` y `docs/tarea5/MATRIZ_TAREA5.md` tenían cambios. `AGENTS.md` y `.DS_Store` estaban sin seguir. |
| Stack web | Ionic Angular **8.8.20**, Angular **22.3.0**, TypeScript **6.0.3**, Capacitor **8.6.2**. Plugins actuales de Capacitor **App 8.1.2** y **Network 8.0.1**. Ionic Storage **4.0.0**, RxJS **7.8.2**, pdf-lib **1.17.1**, fflate **0.8.3**, Ionicons **^8.0.13**. La configuración completa está en `package.json` y `package-lock.json`. |
| Node | El proyecto pide `^24.15.0`. Tarea 5 se verificó con **24.22.3**. El binario actual del PATH es **26.14.0**, fuera del contrato. `node_modules` no existe en este checkout. Antes de implementar, seleccionar Node 24 compatible y recuperar el entorno reproducible con `npm ci`. |
| Android | Android Studio **2026.2**. JDK disponible **Zulu 25.0.5.1**. Gradle Wrapper **9.9.2**, AGP **9.4.0** y Kotlin integrado **2.2.10** según el POM de AGP. [Kotlin integrado](https://developer.android.com/build/migrate-to-built-in-kotlin). [POM de AGP 9.4.0](https://dl.google.com/dl/android/maven2/com/android/tools/build/gradle/9.4.0/gradle-9.4.0.pom). |
| SDK | `~/Library/Android/sdk`. Build Tools **36.0.0**, `compileSdk` y `targetSdk` **37**, `minSdk` **24**. Android Emulator **37.3.10.0**, imagen Android 17/API 37 Google Play **ARM64**, revisión **7**, disponible. |
| APK | Paquete `com.garagetitan.ionic.evolution`, **1.5.0**, código **7**. Firma verificada con `apksigner` y manifiesto leído con `aapt2`. SHA-256 `5e894e5eee499b452a4d07c9de9dfed4e078fc784bdf675ed9f3b715ae880032`. Se conserva el APK de Tarea 5 en `output/TAREA_5_1.5.0/`. ADB no tiene dispositivos conectados en los que consultar una instalación actual. |

### Funciones existentes y evidencia

| Área | Funciones constatadas en el repositorio |
|---|---|
| Vehículos y servicio | Inicio con resumen, garaje, gestión de vehículos, historial de servicios, combustible, gastos y consumo, planes, avisos y documentos. Rutas en `src/main.ts`, almacenamiento y reglas en `src/app/workspace/`. |
| Medios e informes | Galería, carga y toma de fotos, visor, dictado y gestos, PDF, archivos ZIP de copia y restauración, y datos de muestra. Implementación en `pages/`, `ap3/` y `workspace/`. |
| AP4 | Estado de conectividad, guardado local, cola de sincronización, sincronización con receptor y recuperación. Código en `src/app/ap4/`. |
| Tarea 5 | Connect mediante Wi-Fi Direct, selección y consentimiento, envío de nombre y kilometraje, importación local con acuse y deduplicación. Código en `src/app/connect.service.ts`, `src/app/pages/connect.ts` y `android/app/src/main/java/com/garagetitan/ionic/connect/`. |
| Navegación | Menú y panel adaptativo de AP3, tres pestañas académicas, temas y ajustes. Código en `src/app/ap3/navigation.ts`, `src/app/frame.ts` y `src/app/tabs.ts`. |

La [auditoría de 1.5.0](../tarea5/AUDITORIA_TAREA5.md) conserva TypeScript, ESLint, compilación Angular, Gradle release, Lint Android sin incidencias, **19** pruebas TypeScript, **1** JVM, **22** Playwright y **5** instrumentadas. La [matriz T5](../tarea5/MATRIZ_TAREA5.md) conserva tres transferencias y **25/26** controles técnicos, con TalkBack parcial. Son resultados históricos. Esta fase ejecutó inspección estática, comprobación del APK, verificación remota e inventario del SDK.

## Auditoría de ubicación y sensores

- El manifiesto de 1.5.0 limita `ACCESS_COARSE_LOCATION` y `ACCESS_FINE_LOCATION` a Android **API 32 e inferiores** para el flujo histórico de Connect. En API 33 o superior Connect usa `NEARBY_WIFI_DEVICES` con `neverForLocation`. Esos permisos históricos nunca solicitan ni devuelven una posición geográfica.
- La búsqueda en el código y las dependencias no encontró `@capacitor/geolocation`, `getCurrentPosition()`, `watchPosition()`, `clearWatch()`, coordenadas geográficas, almacenamiento de muestras, mapa, marcadores, Haversine ni geofencing. Tampoco existe presentación de precisión, hora, altitud, velocidad o rumbo geográficos. Los valores `location` de zonas HTTP o system settings, si aparecen, no constituyen un proveedor.
- La galería ya emplea `GaragePlatformPlugin.java` y `SensorManager.TYPE_ACCELEROMETER`, con registros y cancelación en `src/app/workspace/tilt.ts`. Su comportamiento tiene evidencia Android histórica en `evidence/auditoria-131/android/06-acelerometro.png`. `@capacitor/motion` y una pantalla de ejes en tiempo real están pendientes.

## Compatibilidad recomendada

| Dependencia | Versión candidata y punto de prueba |
|---|---|
| `@capacitor/geolocation` | **8.2.6**, etiqueta npm `latest-8`, declara `@capacitor/core >=8.0.0` y publica tipos. Permite lectura puntual, seguimiento, borrado del observador, precisión y campos opcionales. Verificar manifest fusionado y recepción precisa y aproximada en API 37, y comprobar el mínimo 24 o documentar qué versión anterior se pudo probar. La ruta de reserva `LocationManager` funciona según dispositivo y disponibilidad del proveedor. [API](https://capacitorjs.com/docs/v8/apis/geolocation). [Paquete](https://www.npmjs.com/package/@capacitor/geolocation/v/8.2.6). |
| `@capacitor/motion` | **8.0.1**, etiqueta npm `latest-8`, declara el mismo peer de Capacitor y publica tipos. Su implementación usa Web APIs. Confirmar `accel` en el **WebView de la APK**, no solo en Chromium, y verificar datos finitos. Mostrar m/s² e indicar si se usa aceleración con gravedad. [API](https://capacitorjs.com/docs/v8/apis/motion). [Paquete](https://www.npmjs.com/package/@capacitor/motion/v/8.0.1). |
| Leaflet y tipos | **Leaflet 1.9.4 estable** y **@types/leaflet 1.9.23**. Importar por npm y cargar la hoja CSS y los iconos desde recursos del proyecto, verificar empaquetado en Angular 22. La guía principal ahora muestra una beta 2.0. [Leaflet estable](https://leafletjs.com/reference-1.9.4.html). [Tipos](https://www.npmjs.com/package/@types/leaflet/v/1.9.23). |
| OpenStreetMap | Teselas HTTPS de la zona a la vista, atribución visible, caché HTTP ordinaria, sin precarga masiva. Verificar desde Capacitor el User-Agent propio o identificación válida, el Referer donde aplique y el comportamiento real de la caché. Si la configuración de WebView no cumple la política, elegir un proveedor OSM compatible antes de la entrega. [Política de teselas](https://operations.osmfoundation.org/policies/tiles/). |

Las versiones se contrastaron con el registro npm y las APIs oficiales. La compilación combinada, el funcionamiento en API 37 y en versiones anteriores siguen por probar.

## Arquitectura y navegación propuestas

**Menú → GarageTitan Location → Ubicación · Rastreo · Zonas · Sensores.** Una ruta Angular diferida, dentro del menú y del panel de la app actual. En teléfono, selector de sección con texto y contenido apilado. En tableta, controles y resultados al lado del mapa. El mapa tiene botón **Centrar**, zoom accesible y descripción textual con latitud, longitud, precisión y fecha.

| Archivo propuesto | Responsabilidad |
|---|---|
| `src/app/location/location-page.ts` | Vistas de ubicación, seguimiento, zona y sensor. Navegación y avisos. Última muestra validada con hora y precisión. |
| `src/app/location/location.service.ts` | Gestionar permiso, servicios activos, posición y errores. Un observador, con protección frente a arranques concurrentes y callbacks tardíos. Limpiar con `clearWatch` al detener, salir, pasar a segundo plano o revocar permiso. |
| `src/app/location/map.component.ts` | Inicializar y desmontar Leaflet, teselas, marcador, círculo de precisión, ruta polilínea y radio de zona. Al mover el mapa, ceder control al usuario hasta que pulse **Centrar**. |
| `src/app/location/geofence.ts` | Función pura de Haversine en metros, rango y validación de entradas, clasificación y transiciones. |
| `src/app/location/motion.service.ts` | Listener `Motion.addListener('accel', ...)`, X/Y/Z, m/s², estado de disponibilidad y limpieza del handle propio. Limitar la frecuencia de render sin descartar la comprobación de origen. |
| `src/main.ts`, `src/app/ap3/navigation.ts`, manifiesto | Añadir el acceso y permisos de ubicación de primer plano a la APK existente. Aislar Connect y su permiso de proximidad. |
| `tests/location*.test.ts`, `e2e/location*.spec.ts` | Cálculo, estados, carreras de observadores, recuperación, accesibilidad y regresión. Rutas definitivas según organización del repositorio. |

- **Ubicación.** Inicia con explicación y botón **Obtener ubicación**. Formatear decimal y metros de acuerdo con la precisión. Presentar hora de la muestra y aclarar cuando la última lectura ya no está vigente. Mostrar altitud, velocidad o rumbo solo si tienen uso y la API aporta valores válidos.
- **Rastreo.** **Iniciar rastreo** y **Detener rastreo** como acciones separadas. Mostrar estado, duración, muestras, ruta y distancia. Filtrar saltos informados con mala precisión, limitar puntos en memoria, registrar última muestra y detener al abandonar la sesión. Mantener la sesión en primer plano y acotada al módulo.
- **Zonas.** Seleccionar centro en el mapa o mediante coordenadas válidas y radio positivo. Haversine con un radio terrestre explícito en metros, límites válidos de latitud y longitud y pruebas en el antimeridiano. Convención geométrica inclusiva `distancia ≤ radio`. Cuando el margen de precisión cruza el límite, indicar **Cerca del límite · precisión insuficiente** y esperar una posición concluyente antes de cambiar de estado. Evaluación en primer plano.
- **Sensores.** **Iniciar lectura** y **Detener lectura**, valores X/Y/Z y unidades, texto para datos no disponibles. Los datos describen el movimiento del teléfono. Con TalkBack, anunciar cambios de estado y evitar locución para cada nueva lectura.
- **Diseño.** Reutilizar temas y patrones de controles actuales, objetivos táctiles de 48 dp, orden de foco lógico y estados con texto, icono y color. Revisar contraste, reflujo al 200 %, rotación y mapa accesible por controles y descripción.
- **Estacionamiento opcional.** Solo tras cerrar los seis requisitos. Proponer guardar voluntariamente una ubicación por vehículo, con fecha, precisión, cálculo de distancia y opciones de editar o borrar en Ionic Storage. Excluir de AP4, Connect y respaldos predeterminados hasta definir privacidad y consentimiento.

### Permisos, errores y privacidad

| Situación | Presentación y recuperación propuestas |
|---|---|
| Ubicación precisa o aproximada | Si hay permiso preciso, solicitar lectura de alta precisión de forma explícita. Aceptar permiso aproximado y mostrar precisión, con explicación cuando resulte insuficiente para una zona pequeña. |
| Denegación o bloqueo permanente | Mostrar el estado real de Android, ofrecer reintento si corresponde o **Abrir ajustes de la app**. Al regresar, volver a consultar permisos. Evitar diálogos repetidos automáticamente. |
| Servicio apagado o ajuste rechazado | Mostrar **Ubicación desactivada**, ofrecer abrir los ajustes de ubicación y reintentar. Manejar por separado errores de Play Services, timeout y posición desconocida. |
| Timeout, posición ausente o revocación | **No se obtuvo una ubicación** con acción **Reintentar**. Detener el seguimiento si el acceso desaparece. Mostrar una muestra previa únicamente como histórica, con fecha y precisión. |
| Mala precisión | Mostrar el radio de precisión, sugerir nueva lectura y suspender transiciones de zona no concluyentes. |
| Internet o proveedor cartográfico caído | **Mapa sin conexión** o **No se pudo cargar el mapa** según el caso, reintento para las teselas y panel de coordenadas independiente. Validar por separado caso GPS disponible y caso GPS sin lectura. |
| Sensor sin muestras útiles | **Acelerómetro no disponible** tras esperar una lectura válida. Liberar listener y permitir reintentar. Tratar muestras nulas como ausentes. |

Solicitar ubicación al entrar voluntariamente en el flujo. Android 12 o posterior permite elegir aproximada incluso al solicitar precisa. Revisar la fusión del manifiesto para que se declaren `COARSE` y `FINE` sin el límite histórico en el módulo Location y que Connect siga usando su canal de permisos según API. Evitar permisos de ubicación en segundo plano. Aislar datos de ubicación de Connect, de la cola AP4 y de servicios propios. Las teselas comunican al proveedor zona visualizada, zoom y datos de conexión, aunque la app no transmita explícitamente latitud y longitud. Conservar en memoria la sesión ordinaria y usar únicamente lugares públicos para las pruebas. [Permisos de Android](https://developer.android.com/develop/sensors-and-location/location/permissions).

## Matriz académica

| ID | Requisito de la consigna compartida | Candidato, prueba y evidencia | Estado |
|---|---|---|---|
| I1 | Latitud, longitud y precisión actuales | Servicio y página de ubicación, con punto inyectado por Android Emulator y panel con hora y precisión. | Pendiente |
| I2 | Mapa interactivo Leaflet + OSM y marcador | Componente de mapa, capturas de marcador, círculo, atribución, zoom y desplazamiento. | Pendiente |
| I3 | Rastreo mediante `watchPosition()` | Capturar varias posiciones de una ruta del emulador, variación del marcador y detención real observada. | Pendiente |
| I4 | Errores por falta de posición, permiso denegado y servicio apagado | Pruebas Android reales de permisos y ajustes, más pruebas curadas del estado de proveedor sin fix. | Pendiente |
| I5 | Geofencing simulado mediante Haversine | Función pura, pruebas dentro/fuera/límite y captura del cruce de zona mediante ruta del SO. | Pendiente |
| I6 | Acelerómetro o giroscopio con `@capacitor/motion` | Variar la inclinación en Virtual Sensors, comprobar X/Y/Z y detención de lecturas. | Pendiente |
| A1 | Código fuente Ionic completo en ZIP | ZIP de revisión final, limpio, sin credenciales, con instrucciones y SHA-256. | Pendiente |
| A2 | Repositorio público o accesible al docente | Enlace a rama o etiqueta correspondiente a Tarea 6 y cotejo con el ZIP. | Pendiente para T6. Proyecto base público. |
| A3 | Mínimo seis capturas auténticas | Selección del plan de evidencias, con versión, dispositivo, estado y fecha. | Pendiente |
| A4 | Video de dos a tres minutos | OBS, escritorio real y secuencia de 2:40. Verificar duración y reproducir completo. | Pendiente |
| A5 | Informe Word o PDF | Portada institucional, proceso, capturas y enlace comprobable al video. | Pendiente |
| A6 | Datos completos de portada | Asignatura, Unidad VI, RA, participante, matrícula, NRC y fecha según la consigna. | Pendiente de evidencia institucional para RA y NRC. |

No se localizó `Guia_Localizacion_Ionic.pdf` en los archivos del proyecto, Descargas ni los resultados del Drive conectado. Tampoco se pudo autenticar la redacción literal del RA de Unidad VI o el NRC vigente. El **1191** de documentos previos es una referencia histórica y el código **ISW-307** no es un NRC. Para confirmar los datos se necesita la guía o captura de la actividad del aula y el encabezado oficial del grupo o inscripción con el NRC. La matriz parte del texto compartido y queda sujeta a cotejo con el enunciado original.

## Matriz de validación

Cada ID es un control. **0/28 ejecutados y aprobados para Tarea 6** en el diagnóstico. Las pruebas con entradas controladas de cálculo y ciclo de vida se identifican como unitarias. La demostración funcional validará el APK con proveedores de Android.

| ID | Control | Método y evidencia |
|---|---|---|
| V01 | Posición mediante API real | AVD, punto en Extended Controls y JSON de la lectura obtenida por la APK. |
| V02 | Latitud y longitud visibles | Comparar panel con posición del proveedor, respetando redondeo. |
| V03 | Precisión y hora | Comprobar valor finito, metros y timestamp de la muestra. |
| V04 | Actualización manual | Cambiar el punto del AVD y volver a pulsar **Obtener ubicación**. |
| V05 | Leaflet funcional | Verificar red de teselas, CSS y render en Android. |
| V06 | Marcador visible | Cotejo del marcador y su círculo con las coordenadas. |
| V07 | Desplazamiento, zoom y centrado | Gestos y botones, incluidos controles teclado/TalkBack. |
| V08 | Atribución | Comprobar texto y enlace OSM visibles en teléfono y vista amplia. |
| V09 | Inicio de watchPosition | Confirmar un solo observador y estado activo. |
| V10 | Múltiples ubicaciones | Reproducir ruta GPX/KML del AVD y cotejar al menos tres muestras. |
| V11 | Marcador y ruta se actualizan | Capturas secuenciales o video de ruta y cambio de posición. |
| V12 | Detención | Mover el AVD con seguimiento detenido y comprobar que el contador no avanza. |
| V13 | Liberación de observadores | Pruebas de doble inicio, salida, segundo plano y callback tardío. |
| V14 | Precisa, aproximada, denegada y bloqueada | Casos Android con instalación limpia/permisos, Ajustes y revocación en sesión. |
| V15 | Servicios de ubicación apagados | Desactivar desde Ajustes, verificar error y luego recuperación. |
| V16 | Timeout y posición no disponible | Proveedor Android sin muestra en entorno controlado cuando sea viable. Separar prueba unitaria del estado de error y no atribuir un timeout observado a pérdida física de señal. |
| V17 | Precisión insuficiente | Pruebas de estado con aproximada y cruce del margen de error. |
| V18 | Mapa sin internet | Cortar red, revisar aviso de teselas y lectura con el proveedor si devuelve muestra. Recuperar red y mapa. |
| V19 | Haversine | Pruebas de referencia, punto coincidente, antimeridiano, polos y coordenadas inválidas. |
| V20 | Dentro | AVD en el interior de la zona y aserción por distancia. |
| V21 | Fuera | AVD fuera del radio y captura. |
| V22 | Transición de entrada y salida | Dos cruces en ruta Android, sin oscilación por margen de error. |
| V23 | Límite y radio | Probar igualdad geométrica, valores positivos, borde con incertidumbre y entradas inválidas. |
| V24 | Acelerómetro | Abrir la APK y generar un evento Motion vía Virtual Sensors. Probar además sensor ausente o sin muestras. |
| V25 | Ejes X, Y, Z | Cambios de postura del emulador y reporte en m/s² con y sin gravedad según soporte. |
| V26 | Detención y liberación del sensor | Detener, salir y rotar. Confirmar que no quedan listeners ni actualización visible. |
| V27 | Regresión de 1.5.0 | TypeScript, lint, producción, unitarias, Playwright, Gradle, Lint Android e instrumentadas pertinentes. |
| V28 | AP4 y Connect preservados | Cotejar cola y sincronización AP4. Confirmar permisos y transferencia Connect entre dos dispositivos si es necesario para verificar el manifiesto modificado. |

**Complementarios fuera de los 28 controles**. Persistencia, edición y borrado del estacionamiento, giroscopio, recorrido y precisión física. Si se implementa estacionamiento, añadir pruebas de integridad, eliminación y alcance de respaldos antes de darlo por terminado.

## Entorno y secuencia de implementación

1. **Diagnóstico y limpieza.** Por confirmación del usuario, se eliminaron `GarageTitan_AP3_API37`, `GarageTitan_AP3_Tablet_API37`, `Medium_Phone_API_37.0` (GarageTitan - Celular de desarrollo), `GarageTitan_T5_Emisor_API37` y `GarageTitan_T5_Receptor_API37` con sus datos locales. No estaban ejecutándose. Android Emulator reporta **0 AVD**, ADB **0 dispositivos**. El espacio disponible pasó de **17.955.888** a **37.882.364 KiB** en el volumen de datos, unos **19 GiB** de diferencia. Se conservaron la imagen compartida del SDK, el código, los ZIP, los APK y las evidencias académicas. El protocolo de emuladores consta en `AGENTS.md` y `~/.codex/AGENTS.md`. Esta fase no requiere un AVD nuevo.
2. **Tras autorización.** Preparar rama de Tarea 6, Node 24 compatible y JDK del proyecto. Ejecutar la línea base, instalar solo los candidatos necesarios y revisar diff de lockfile y manifiesto fusionado. Crear **un teléfono** `GarageTitan_T6_Localizacion_API37` en Android Studio → Device Manager → Create Virtual Device, con Android 17/API 37 Google Play ARM64 ya disponible. Sin reinstalar SDK ni crear perfil de tablet.
3. **Implementación por bloques.** Ubicación y permisos → mapa y errores de teselas → rastreo y zonas → acelerómetro → accesibilidad y regresión. Publicar evidencias y documentación solo cuando se coteje la revisión.
4. **Pruebas virtuales.** En ventana independiente, **Extended Controls → Location** para un punto, rutas y GPX/KML. **Virtual Sensors → Device Pose/Additional sensors** según imagen para postura y controles disponibles, con datos obtenidos por Motion en WebView. Probar rotación y tamaño ampliado en el mismo AVD, ubicación del sistema apagada y modo sin red. El soporte de herramientas está documentado. GPS, sensores y WebView del nuevo perfil aún no se probaron. [Controles extendidos de Android](https://developer.android.com/studio/run/emulator-extended-controls?hl=es-419).
5. **Validaciones que pueden necesitar otro equipo.** Cuando se ejecute V28, reutilizar un Android físico autorizado si está disponible o crear un segundo AVD temporal solo para Connect y retirarlo al terminar. Para probar versiones anteriores, usar un dispositivo disponible o justificar un perfil temporal según compatibilidad y espacio. ADB no detectó Android físico. Medir GNSS y movimiento físicos en una ubicación pública si hay un equipo disponible.
6. **Entrega.** Instalar la APK 1.6.0 en el único AVD permanente, verificar versión o huella, arrancar desde Device Manager y dejar iniciable en **GarageTitan Location → Ubicación**, sin seguimiento ni sensor activos. Documentar pantalla, versión, permisos y datos. Usar **▶** junto al perfil. El APK actual 1.5.0 carece del módulo, por eso el perfil se pospone hasta que sea útil.

### Riesgos y decisiones de calendario

- El plazo del 16 de diciembre favorece cerrar los seis requisitos por encima de estacionamiento y giroscopio. Hito inicial verificable, primera posición precisa y aproximada con APK en API 37.
- La API de ubicación puede variar por proveedor, condición de red y permisos. La ausencia de teselas y la de posición se tratarán con estados separados. Al revisar compatibilidad, contrastar API 24 declarada con pruebas reales disponibles.
- WebView puede no entregar datos útiles de Motion aunque el sensor esté expuesto. Validarlo al principio de implementación para detectar el bloqueo con tiempo.
- Validar GPS apagado y permisos con el SO. Para una ruta repetible usar GPX/KML del emulador en un lugar público. Identificarla expresamente como ruta virtual y conservar prueba física independiente si se realiza.
- Ante un acceso no verificable al aula, mantener RA y NRC como pendientes. Reservar el último bloque de tiempo para el ZIP, revisión de documentación y entrega.

## Evidencias y video

Plan de **14 capturas auténticas**. 01 acceso al módulo, 02 solicitud explícita, 03 coordenadas y precisión, 04 mapa con marcador y atribución, 05 mapa centrado/zoom, 06 rastreo iniciado, 07 varias muestras y ruta, 08 rastreo detenido, 09 dentro de zona, 10 fuera de zona, 11 permiso denegado, 12 ubicación desactivada, 13 mapa sin red, 14 acelerómetro X/Y/Z. Registrar origen de cada captura, versión de APK, AVD, escenario y hora. Seleccionar al menos seis con cobertura de los requisitos.

| Tiempo | Recorrido de video propuesto |
|---|---|
| 00:00–00:18 | Presentar la aplicación, el propósito y el acceso GarageTitan Location. |
| 00:18–00:45 | Obtener ubicación mediante Android, leer latitud, longitud y precisión, mostrar marcador y zoom de Leaflet. |
| 00:45–01:15 | Iniciar watchPosition y reproducir ruta desde Extended Controls. Señalar nuevas muestras y cambios de marcador. |
| 01:15–01:43 | Mostrar zona, distancia al centro y cruce de dentro a fuera. Detener al completar el tramo. |
| 01:43–02:08 | Activar acelerómetro y variar postura desde Virtual Sensors de Android. Ver X/Y/Z y detener lectura. |
| 02:08–02:31 | Demostrar error de ubicación desactivada o permiso denegado y después la recuperación. |
| 02:31–02:40 | Resumir y cerrar. |

Grabar en OBS desde el escritorio real, con la ventana del emulador y Controles extendidos solo cuando aporten evidencia. Reservar pausas para narración. Auditar tamaño y nitidez, reproducir el video completo y confirmar **2:00–3:00** antes de enlazarlo al informe.

## Indicadores de Tarea 6

Cada criterio vale un punto y solo suma cuando se completa. El avance global suma numeradores y denominadores sin ponderar. La implantación, las pruebas y los entregables se cuentan por su propio producto, no por la existencia del plan.

| Grupo | Aprobados / total | Resultado | Criterios |
|---|---:|---:|---|
| Implementación | 0/6 | 0,0 % | I1–I6 de la matriz académica. |
| Validación | 0/28 | 0,0 % | V01–V28, excluidas las opciones y pruebas físicas complementarias. |
| Diseño y UX aplicado | 0/6 | 0,0 % | Navegación adaptativa, ubicación/mapa legibles, controles de seguimiento, zonas, sensores y errores, y accesibilidad/temas. |
| Documentación | 5/8 | 62,5 % | Completos inventario, arquitectura/compatibilidad, matrices, entorno y plan de evidencias/video. Restan cotejo de fuentes institucionales, documentación de implementación final y resultados/evidencias finales. |
| Cumplimiento académico | 0/6 | 0,0 % | A1–A6 de entrega específica. Los requisitos funcionales tienen el grupo I1–I6. |
| Global | 5/54 | 9,3 % | Suma de los cinco grupos para Tarea 6. |
