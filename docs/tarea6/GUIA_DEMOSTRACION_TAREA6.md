# GarageTitan Location · Guía de demostración

## Antes de empezar

1. En Android Studio abre **More Actions → Virtual Device Manager** en la bienvenida, o **Tools → Device Manager** desde un proyecto. Inicia **GarageTitan_T6_Localizacion_API37** con ▶ y abre **GarageTitan Ionic Evolución**. Android 17/API 37 ARM64, APK 1.6.0 código 8. La pantalla de arranque es **Inicio**.
2. El garaje contiene datos ficticios, incluido **Toyota RAV4 Hybrid 2019 · 96.240 km**. Entra en **Abrir navegación → GarageTitan Location → Ubicación**. Al abrir el módulo, el rastreo y la lectura de movimiento están detenidos. Android tiene habilitada la ubicación y concedido el permiso preciso para la toma principal.
3. Abre **More (…) → Extended Controls → Location → Single points** del emulador. Busca `18.473760, -69.883150` (Zona Colonial, Santo Domingo), selecciona el punto y pulsa **Set location**. Al terminar, volverás a ese punto.

## Recorrido · 2:40

| Tiempo | Acciones y comprobaciones |
|---|---|
| 00:00–00:18 | Presenta la app en **Inicio** y entra en **GarageTitan Location**. |
| 00:18–00:42 | En **Ubicación**, pulsa **Obtener ubicación**. Señala **Latitud**, **Longitud**, **Precisión** y la hora. Desliza desde la tarjeta de coordenadas para ver el mapa completo. Prueba los controles de zoom y **Centrar mapa**. Muestra el marcador y la atribución **© OpenStreetMap**. |
| 00:42–01:02 | Abre **Zonas**, toca **Usar mi ubicación**, deja **Radio (m)** en **150** y pulsa **Aplicar zona**. Con `18.473760, -69.883150` estás dentro. `18.474230, -69.883150` es un segundo punto interior, a unos 52 m. |
| 01:02–01:43 | En **Rastreo**, pulsa **Iniciar rastreo**. En **Location**, cambia el punto dentro de Android Emulator. Usa `18.475640, -69.883150` para salir del radio, a unos 209 m. Muestra muestras, distancia y marca en el mapa. En **Zonas**, muestra **Fuera de la zona**. Regresa al punto inicial para mostrar **Entrada en la zona** y pulsa **Rastreo → Detener rastreo**. El archivo `ruta-publica.gpx` del paquete ofrece el recorrido de ida y vuelta. Cárgalo con **Load GPX/KML** y ejecútalo con **Run**. |
| 01:43–02:06 | En **Sensores**, pulsa **Iniciar lectura**. Abre **Virtual sensors → Device Pose** y cambia suavemente la inclinación del teléfono. Señala **Eje X**, **Eje Y**, **Eje Z**, **m/s²** e **Incluye gravedad** si aparece. Pulsa **Detener lectura**. |
| 02:06–02:32 | Muestra los estados de error a partir de las pruebas descritas abajo. Para respetar el tiempo, conserva el resultado de cada intento y acorta la espera en tu edición. |
| 02:32–02:40 | Concluye. Indica que Android entrega las posiciones y las lecturas virtuales y que el dispositivo determina la geolocalización. |

## Cómo demostrar los errores y repetir

- **Permiso denegado.** En Android entra en **Settings → Apps → GarageTitan Ionic Evolución → Permissions → Location** y retira el acceso. Abre **Ubicación → Obtener ubicación**. Si aparece el diálogo de Android, pulsa **Don’t allow**. La app muestra **Permiso de ubicación denegado** y ofrece otra solicitud o **Abrir ajustes de la aplicación**.
- **Servicios desactivados.** En **Settings → Location**, apaga **Use location**. Vuelve a **Obtener ubicación** o **Actualizar ubicación**. Cierra el diálogo de Android si ofrece reactivarla. Se muestra **Servicios de ubicación desactivados**. Reactívalos desde **Abrir ajustes de ubicación**.
- **Sin posición.** Mantén activos los servicios de ubicación. Detén el recorrido del emulador y solicita una lectura con permiso aproximado, sin enviar un punto nuevo. En el ensayo, el proveedor Android con ese permiso agotó 15 segundos y GarageTitan mostró **Tiempo de espera agotado**. Android puede devolver una muestra válida en otro intento. Si ocurre, usa la captura auténtica de timeout incluida como evidencia del caso.
- **Repetir.** Detén rastreo y sensor. Restablece permiso preciso, ubicación y red. Vuelve a **Inicio** y abre de nuevo el módulo. Si prefieres volver a una sesión limpia, cierra y reabre GarageTitan. Los vehículos permanecen. Envía el punto público inicial y vuelve a aplicar la zona de 150 m.

El ensayo con entradas del emulador duró **160,0 s** y comprobó el tramo de ubicación, el cruce de zona, movimiento y recuperación de servicios. El registro conserva las marcas reales. Las pruebas de denegación y timeout se ejecutaron por separado.
