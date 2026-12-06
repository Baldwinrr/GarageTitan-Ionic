# Auditoría técnica de Tarea 5 · GarageTitan Ionic Evolución 1.5.0

La práctica usa Wi-Fi Direct para enviar una ficha vehicular consentida entre dos instalaciones Android independientes. El receptor muestra la vista previa, escribe en el garaje cuando se pulsa **Importar copia** y devuelve un acuse. En la versión definitiva se repitió el flujo desde un receptor vacío y con datos de aplicación independientes.

## Identidad y preservación

| Control | Resultado |
|---|---|
| Rama local | `desarrollo/tarea5-1.5.0`, basada en `401757e`. Etiqueta pública `v1.4.0` conservada en `d00b7ff`. |
| APK | `com.garagetitan.ionic.evolution` 1.5.0, código 7, mínimo API 24 y destino API 37. Firma v2/v3 con el mismo certificado de desarrollo que AP4. |
| Identidad del APK | SHA-256 `5e894e5eee499b452a4d07c9de9dfed4e078fc784bdf675ed9f3b715ae880032`. Huella extraída en ambos AVD. Se cotejaron 64 activos Angular y 66 activos sincronizados por Capacitor con el contenido del APK. |
| Herramientas | Node 24.22.3 compatible con el contrato `^24.15.0`. Ionic 8.8.20, Angular 22.3.0 y Capacitor 8.6.2, manteniendo las dependencias fijadas de AP4. Gradle 9.9.2. |
| Android | Emulator 37.3.10.0, imagen Google Play Android 17/API 37 ARM64, revisión 7. Ambos Android tuvieron identidad propia y roles cliente y propietario. |
| Perfiles anteriores | Tres perfiles de AP3/AP4 conservados. Sus seis archivos de configuración coincidieron por SHA-256. Se cotejaron 83 huellas de entregas previas. |

## Cambios de esta revisión

- Idempotencia por identidad estable del vehículo y deduplicación tras cambios en el odómetro. Las claves locales anteriores que no son UUID reciben un identificador Connect persistente al compartir.
- Lectura JSON estricta con rechazo de campos repetidos y de tipos no admitidos, sobre el mismo protocolo y sockets del grupo.
- Mensajes diferenciados para ficha inválida, interrupción, tiempo de espera y acuse no recibido. El usuario puede volver a comprobar Wi-Fi y abrir los ajustes de permisos.
- El receptor muestra el nombre anunciado por Android. La búsqueda presenta la selección del equipo sin depender de un sufijo anonimizable.
- Tras importar, **Ver mi garaje** y **Preparar recepción** están disponibles. Una prueba de la versión candidata detectó la ausencia de la segunda acción al volver a la pantalla. Se corrigió y se verificó en el APK definitivo.

## Regresión de software

La línea base 1.4.0 pasó TypeScript, ESLint y 17 unitarias TypeScript. Sobre 1.5.0 se ejecutaron TypeScript, ESLint, Angular de producción, sincronización Capacitor, 19 unitarias TypeScript, 1 JVM y 22 recorridos Playwright. Gradle construyó la variante release. Lint debug y release, cero incidencias. Las 5 instrumentadas se ejecutaron contra el APK definitivo firmado, incluyendo validación de tramas por sockets Android, interrupción a mitad de trama y pérdida de acuse desde el transporte. El aviso existente de Angular sobre CommonJS de PDF y los avisos de configuración de Gradle no causaron fallos. Los resultados de AP3 y AP4 anteriores siguen históricos.

El recorrido real se operó con entradas normales de Android y reconocimiento de pantalla. Las capturas PNG provienen de `adb exec-out screencap -p`. El transporte de la ficha se verificó con `dumpsys wifip2p` e interfaces `p2p-wlan0-0`. Las listas de `adb reverse` estaban vacías. La prueba de tramas inválidas instrumentada usa sockets del código nativo en loopback y se registra como tal.

## Corridas y condiciones adversas

Las tres corridas del APK definitivo empezaron con los datos de la app repuestos independientemente en ambos perfiles, A con el Mazda y B vacío. Transferencia, acuse y reapertura pasaron en **47,1 s**, **37,6 s** y **36,2 s**, incluidos restablecimiento y comprobación. Son tiempos del procedimiento completo de prueba, no medidas de velocidad de la radio.

El reenvío normal devolvió duplicado. El rechazo se mostró en A y B, y el botón de cancelación desmontó el grupo. Para el caso de corte se apagó Wi-Fi en A después de que B viera la ficha. B siguió vacío y la conexión siguiente permitió importar. Al revocar red local, Android terminó el proceso B y retiró el grupo. La nueva entrada bloqueó la recepción sin permiso. Se pudo volver a **Preparar recepción** tras solicitarlo.

Para perder un acuse en P2P real se pausó por consola el Android emisor una vez recibida la vista previa. Con A detenido, B importó y mostró el Mazda en su garaje. Se cerró A sin reanudar la ejecución anterior y se arrancó de nuevo conservando su ficha. Al repetir la transferencia, el receptor devolvió duplicado. El guardado, la ausencia del emisor en el momento del acuse y el reenvío constan en registros y capturas distintas.

## Revisión visual y equipo

Connect se revisó en los dos temas, al 130 % y 200 % de escala Android y con vista amplia de 1440 × 1000 y panel lateral. Se comprobó que **Preparar recepción** seguía visible o alcanzable desplazando. Los seis pares de texto y fondo medidos dieron entre **6,27:1 y 12:1**. Las acciones tienen un mínimo de 44 px CSS de alto y las filas del selector, 48 px CSS. Android vinculó TalkBack con feedback hablado y el árbol de accesibilidad expuso el botón de preparar recepción. Se conserva pendiente comprobar la pronunciación y el recorrido completo con TalkBack. En Inicio los accesos rápidos mostraron recorte al 200 % y quedaron registrados aparte de Connect.

La imagen del SDK se compartió entre los dos AVD. En una muestra con ambos activos, los procesos consumían en conjunto aproximadamente **4,5 GiB RSS** y los dos discos de perfil ocupaban aproximadamente **3,5 GiB**. Los valores corresponden a esta carga y estado del Mac de 16 GiB. La consola reportó `qtwindow` para ambas instancias. La pantalla bloqueada impidió comprobar su composición real y fluidez en OBS.

El ensayo cronometrado duró **2:40**, con pausas para la futura narración. La ficha quedó visible en B a los **86,6 segundos**. El ensayo se ejecutó sobre el mismo APK y los dos perfiles de Tarea 5. Los datos de la toma se repusieron después para dejar A con el Mazda y B vacío.

## Reproducibilidad y alcance académico

Consulta [la matriz](MATRIZ_TAREA5.md), [la arquitectura](ARQUITECTURA.md), [el boceto](BOCETO_CONNECT.svg) y [la guía de grabación](GUIA_GRABACION_TAREA5.md). El profesor solicita el documento Word con portada, investigación, cuadro, descripción, diseño, evidencias, resultados, conclusión y enlace a un video de hasta tres minutos, según la consigna reproducida. Este cierre aporta material técnico para ese documento. El APK, el ZIP, las huellas, los registros y las capturas originales son respaldos técnicos de esta intervención.

La *Guía de Bluetooth, NFC y Transferencia de Datos en Ionic* de 13 páginas acredita el código ISW-307, período 2026-32 y el facilitador. El original de la consigna, el RA oficial y el NRC institucional quedaron pendientes de cotejo. La transcripción previa permite revisar el alcance y distingue una o varias tecnologías prácticas. No se han preparado un nuevo Word ni un video en nombre del participante.

## Reproducir la compilación

Con Node 24.22.3 y el JDK integrado de Android Studio, desde la raíz del ZIP:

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

El APK de salida de Gradle se alinea y se firma con la clave local. El ZIP contiene fuentes y dependencias declaradas, y excluye claves privadas, SDK, perfiles de Android y datos de grabación. El APK de esta carpeta ya está firmado para instalar en los AVD de Tarea 5.

## Cierre de publicación

La etiqueta `v1.5.0` identifica el commit productivo `e33c4154dc6b01b34a38316f31d68a9753c82d6e`. La rama `desarrollo/tarea5-1.5.0` añade la documentación y 14 capturas revisadas. El ZIP fuente conserva la instantánea `eba80b15c6bf64d6ac2a35ac384b8991ea024478`. Se cotejaron 105 archivos productivos entre la etiqueta, la rama y el ZIP. El archivo `gradlew.bat` usa finales CRLF al exportar según `.gitattributes`. Los 66 activos web sincronizados coinciden con el APK firmado. La [lista de enlaces](ENLACES_DEFINITIVOS.txt) identifica ambas revisiones y sus artefactos locales.

Los 14 PNG seleccionados se revisaron visualmente y se copiaron byte por byte. Solo muestran la app con datos ficticios, el diálogo de Android y nombres de equipos generados por el emulador. Las otras capturas, los registros de host, el APK firmado y el ZIP fuente permanecen disponibles localmente. El paquete de revisión para ChatGPT es un apoyo técnico independiente del Word y del video que exige la actividad.
