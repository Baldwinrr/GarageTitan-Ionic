# Reproducir la demostración AP4

## Preparar el laboratorio

1. Usa el perfil **GarageTitan - Celular de desarrollo** en Android Studio. Inicia un emulador a la vez y confirma su identificador con `adb devices -l`.
2. Usa Node.js **24.22.3**. En el código fuente completo, ejecuta `node tools/ap4/receiver.mjs .cache/ap4/grabacion.sqlite` y deja la terminal abierta. Utiliza exclusivamente datos ficticios. El receptor guarda la base en esa ruta y vuelve a usarla si reinicias el proceso.
3. Con el identificador real del emulador, ejecuta `adb -s emulator-5554 reverse tcp:4384 tcp:4384`. El número `5554` es un ejemplo que debe coincidir con tu instancia. Repite el paso tras reiniciar el emulador.
4. Instala el APK 1.4.0 con `adb -s emulator-5554 install -r GarageTitan-Ionic-1.4.0.apk` y abre GarageTitan. En **Configuración**, activa **Activar laboratorio AP4**. Con red, debe aparecer **Receptor disponible**. El Mac muestra las escrituras en [Receptor AP4](http://127.0.0.1:4384/). Actualiza esa página después del acuse.
5. Para recompilar, ejecuta `npm ci`, `npm run check`, `npm run lint`, `npm test`, `npm run build`, `npm run sync:android` y, desde `android`, `./gradlew assembleDebug testDebugUnitTest lintDebug`. El APK de entrega usa la firma local de pruebas. Una firma diferente no permite actualizar una instalación anterior sin una migración de datos.

## Recorrido de grabación · 3 minutos

| Tiempo | En pantalla | Idea que debes explicar |
|---|---|---|
| 0–30 s | Abre **Inicio** con el indicador **En línea**. | Preséntate y explica que GarageTitan registra el historial de mantenimiento de vehículos. |
| 30–90 s | Baja los ajustes rápidos, activa **Modo avión**, confirma que Wi‑Fi y datos móviles estén apagados y vuelve a la app. Muestra **Sin conexión**. Desactiva el modo avión y muestra **En línea**. Vuelve a activarlo para el siguiente bloque. | El indicador cambia al recibir el evento de Android. La conectividad y la respuesta del receptor se ven por separado. |
| 90–180 s | En **Mi garaje → Añadir vehículo**, usa el nombre `Hyundai Tucson AP4 Grabación` y `69400` km. Si hay tiempo, abre la ficha recién creada, entra a **Servicios → Nuevo servicio**, escribe `Cambio de filtro de aire` y elige una fecha válida. Muestra **1 pendiente** o **2 pendientes**. Sal de modo avión. Espera **Sincronización confirmada** y actualiza el receptor en el Mac. | El alta se guardó primero en el teléfono. Al recuperar la red se envió en automático. El receptor confirmó y muestra los datos que guardó. |

Para repetir una toma crea un nombre ficticio distinto para identificar el nuevo registro. Mantén el mismo archivo SQLite mientras haya operaciones pendientes, ya que sus vehículos sirven de referencia a nuevos mantenimientos. Para una base de grabación limpia, empieza el ensayo con un archivo SQLite nuevo y usa un vehículo creado en esa sesión. Duración máxima de cuatro minutos. Nombre del video `AP4_Rodriguez_Baldwin.mp4`.
