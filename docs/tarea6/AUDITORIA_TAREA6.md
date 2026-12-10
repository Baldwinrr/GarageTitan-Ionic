# Auditoría de GarageTitan Ionic Evolución 1.6.0

**Revisión productiva local** `e4e84da773a69b81b80945c9bd6c60ad86c7919c` · **rama** `desarrollo/tarea6-1.6.0` · **Android** 1.6.0, código 8. Se preservaron las versiones, ramas, archivos y etiquetas anteriores. La nueva revisión se mantiene local.

**Resultado** Los seis requisitos funcionales se comprobaron con la APK firmada en Android 17/API 37. GarageTitan Location usa los servicios Android para geolocalización, Leaflet con OpenStreetMap, watchPosition y clearWatch, Haversine y Capacitor Motion. La actualización desde 1.5.0 conserva el catálogo ficticio. Se verificaron Connect y la persistencia offline con sincronización automática AP4.

## Herramientas y resultados

| Control | Resultado |
|---|---|
| Dependencias nuevas | Geolocation 8.2.6, Motion 8.0.1, Leaflet 1.9.4 y tipos Leaflet 1.9.23. Se mantuvo Capacitor 8.6.2, Ionic 8.8.20, Angular 22.3.0 y TypeScript 6.0.3. |
| Node y Android | Node 24.22.3, Zulu JDK 21.0.13.1, Gradle 9.9.2, AGP 9.4.0, Build Tools 36.0.0. Android Emulator 37.3.10.0. |
| Web y estático | TypeScript, ESLint, compilación Angular, 25 unitarias y 24 Playwright en Edge. Incluye pruebas nuevas de cálculo, errores, ubicación web, zonas, eje sin muestras y diseño accesible. |
| Android | Capacitor Sync reconoció Geolocation nativo. Motion implementa su API mediante WebView. Gradle release, una prueba JVM y seis instrumentadas ejecutadas. Lint debug y release registraron cero errores y un aviso preexistente de versión más reciente de Gradle. |
| Integridad | `apksigner` verificó esquemas v2/v3. Se cotejaron 71 activos Angular y dos activos Capacitor con el contenido del APK. La instalación registrada devuelve el mismo SHA-256 que el archivo. |
| SHA-256 del APK | `5dc5d656159b0b8eee918e52537295bb7c5b6cd2b78e59f44a6c1fdd6e5b5cf4` |

## Entregables y limitaciones

La carpeta `output/TAREA_6_1.6.0/` contiene el APK firmado, el ZIP reconstruible del código fuente, 14 capturas originales y los registros técnicos. `SHA256SUMS.txt` cubre la entrega. Se reprodujo la compilación desde el ZIP extraído y sus 71 activos Angular coincidieron con el APK. El ensayo se registró por etapas y duró 160,0 s.

La APK está firmada con el certificado de desarrollo empleado para 1.5.0. Las pruebas de ubicación y movimiento usan señales virtuales del sistema Android. Las validaciones físicas, la ejecución en una API anterior a 37 y una comprobación auditiva completa con TalkBack quedan pendientes. El ensayo de dictado comprobó la disponibilidad reportada del modelo es-ES y encontró que el dispositivo no lo tenía instalado. No se certifica una nueva transcripción hablada. Parking persistente y giroscopio quedaron fuera al priorizar el alcance obligatorio.

No están completados el video definitivo, el informe académico, la publicación de 1.6.0 ni la entrega en EVA. El RA y el NRC de esta Unidad VI siguen pendientes de una fuente institucional auténtica.

## Lectura recomendada

- [Matriz con los 54 controles](MATRIZ_TAREA6.md)
- [Desarrollo, arquitectura y privacidad](DESARROLLO_TAREA6.md)
- [Flujo de grabación](GUIA_DEMOSTRACION_TAREA6.md)
- Las capturas originales están en `Capturas/` y los resultados comprobables, en `Registros/` del paquete local.
