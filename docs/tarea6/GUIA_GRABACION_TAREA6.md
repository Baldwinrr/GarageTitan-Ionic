# Guía de demostración · 2:40

## Preparación

- En Android Studio abre **More Actions → Device Manager** en la ventana de bienvenida, o **Tools → Device Manager** desde un proyecto. Inicia **GarageTitan_T6_Localizacion_API37** y abre **GarageTitan Ionic Evolución**.
- En **Abrir navegación → GarageTitan Location → Ubicación**, deja el tema claro y el permiso preciso concedido para la toma principal. La captura de solicitud del sistema y la de permiso denegado se pueden mostrar como cortes breves de una toma auténtica.
- En el emulador independiente, abre **More → Location → Single points**. Usa 18.473760°, −69.883150°, Zona Colonial de Santo Domingo. Establece el punto desde el emulador antes de pulsar **Obtener ubicación**. Para el trayecto, usa **Load GPX/KML** y `tools/tarea6/ruta-publica.gpx`. Si la interfaz no permite importar, envía las mismas posiciones vía `adb emu geo fix LONGITUD LATITUD ALTITUD`, con el serial comprobado y unos 4 s entre puntos. Ambos métodos alimentan Android.
- En OBS encuadra la ventana real del emulador y muestra **Extended Controls** únicamente durante la explicación del origen de las lecturas. Usa el tamaño nativo disponible, ventanas legibles y 30 FPS. Guarda una copia de la escena en una colección independiente si hace falta modificar OBS.

| Ventana de tiempo | Acción visible |
|---|---|
| 00:00–00:16 | Presenta GarageTitan y abre **GarageTitan Location** desde **Abrir navegación**. |
| 00:16–00:42 | **Obtener ubicación**. Lee latitud, longitud y precisión. Desplázate empezando por la tarjeta de coordenadas. Muestra el marcador, el zoom y **Centrar mapa**. |
| 00:42–01:02 | Entra en **Zonas → Usar mi ubicación → Aplicar zona**, radio **150 m**. Enseña **Dentro de la zona**. |
| 01:02–01:40 | **Rastreo → Iniciar rastreo**. En **Location** ejecuta la ruta. Muestra el contador y la distancia. En **Zonas** enseña **Fuera de la zona** mientras el punto está a unos 209 m. Vuelve a **Rastreo → Detener rastreo**. |
| 01:40–02:05 | **Sensores → Iniciar lectura**. En **Virtual sensors** cambia la postura y señala los ejes X, Y, Z. Pulsa **Detener lectura**. |
| 02:05–02:32 | Muestra **Permiso de ubicación denegado** mediante toma previa. Desactiva ubicación en Android, pulsa **Actualizar ubicación** y muestra el aviso. Restablece el ajuste y reintenta. |
| 02:32–02:40 | Concluye indicando qué señales proceden del emulador y qué datos mantiene la app durante la sesión. |

Deja **Ubicación** visible y permite que aparezca cada resultado antes de seguir. Para reproducir la secuencia desde cero, vuelve a abrir GarageTitan Location, restablece el punto inicial y comprueba que el rastreo y el acelerómetro estén detenidos. La ruta propuesta dura 32 s dentro del recorrido. El tiempo de respuesta de Android puede exigir cambios de pocos segundos. El video definitivo y la narración quedan pendientes.
