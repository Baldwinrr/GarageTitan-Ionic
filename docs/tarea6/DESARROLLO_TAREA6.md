# GarageTitan Location · Desarrollo y descripción visual

GarageTitan Ionic Evolución 1.6.0 incorpora un acceso **GarageTitan Location** sin modificar el flujo de los módulos anteriores. La ruta diferida se abre dentro de la navegación Ionic existente. Las cuatro vistas comparten encabezado, controles de alto contraste y tema claro u oscuro. En teléfono, los controles van encima del mapa. En tamaño amplio, se colocan al lado.

| Vista | Distribución, acciones y estados |
|---|---|
| Ubicación | Tarjeta de latitud, longitud, precisión y fecha, seguida por un mapa Leaflet con marcador y círculo. **Obtener ubicación**, **Actualizar ubicación** y **Centrar mapa**. Diferencia la última lectura conocida y el error de teselas. |
| Rastreo | Tarjeta de estado, tiempo, muestras y distancia. **Iniciar rastreo** y **Detener rastreo**. Sobre el mapa se ve la polilínea que se forma con posiciones reales entregadas por Android. |
| Zonas | Campo **Radio (m)** y botones **Usar mi ubicación**, **Elegir en el mapa** y **Aplicar zona**. Presenta círculo, distancia, dentro/fuera, cambio de estado y advertencia cerca del borde. |
| Sensores | Tarjeta de ejes X/Y/Z y etiqueta de la aceleración con o sin gravedad. **Iniciar lectura** y **Detener lectura**. Informa cuando el servicio no entrega muestras válidas. |

El código de `src/app/location/` separa la vista, el mapa, los servicios y las matemáticas. `@capacitor/geolocation` 8.2.6 usa `getCurrentPosition`, `watchPosition` y `clearWatch`; la sesión libera el observador al detener, abandonar el módulo o pasar a segundo plano. La ruta filtra ruido y conserva como máximo 1.000 puntos visibles. Leaflet 1.9.4 y sus tipos 1.9.23 usan teselas HTTPS de OpenStreetMap y sus controles de caché HTTP. El usuario ve la atribución y el WebView identifica la app en el User-Agent. Las solicitudes de teselas revelan al proveedor el área visible, el zoom y datos de red.

Haversine convierte grados a radianes, usa radio medio de **6.371.000 m** y acota su argumento para evitar errores de redondeo. El límite matemático se incluye en la zona. Cuando la precisión de la muestra abarca ambos lados del límite, se advierte y se espera una lectura concluyente. La zona se evalúa en primer plano. `@capacitor/motion` 8.0.1 procesa muestras finitas de WebView y retira su listener. La ubicación y el movimiento son del teléfono. Se solicita solo permiso de primer plano y los datos de sesión quedan en memoria, fuera de Connect y AP4. Se priorizó validar el alcance obligatorio y se aplazó el estacionamiento persistente.

Para reconstruir, usar Node **24.22.3**, JDK **21**, SDK Android **37** y Build Tools **36.0.0**. Ejecutar `npm ci`, `npm run build`, `npm run sync:android` y, dentro de `android`, `./gradlew :app:assembleRelease`. El ZIP ya se reconstruyó en una carpeta independiente. Para una instalación de prueba se puede firmar con una clave local. Una actualización sobre una instalación existente requiere su mismo certificado.

[Geolocation v8](https://capacitorjs.com/docs/v8/apis/geolocation) · [Motion v8](https://capacitorjs.com/docs/v8/apis/motion) · [Leaflet 1.9.4](https://leafletjs.com/reference-1.9.4.html) · [Política de teselas OSM](https://operations.osmfoundation.org/policies/tiles/) · [Controles Android Emulator](https://developer.android.com/studio/run/emulator-extended-controls?hl=es-419)
