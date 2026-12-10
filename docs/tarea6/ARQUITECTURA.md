# GarageTitan Location · Arquitectura 1.6.0

GarageTitan organiza el mantenimiento de vehículos. Location añade ubicación del teléfono, proximidad y movimiento local. Permite ver el punto actual, registrar temporalmente un recorrido y comprobar si el teléfono se encuentra cerca de un lugar de interés.

| Capa | Responsabilidad |
|---|---|
| Navegación Angular/Ionic | `src/main.ts` carga el módulo de forma diferida. `ap3/navigation.ts` añade un acceso. `location-page` reúne Ubicación, Rastreo, Zonas y Sensores sin reemplazar los flujos actuales. |
| Ubicación | `location.service.ts` ejecuta `Geolocation.getCurrentPosition`, `watchPosition` y `clearWatch`, registra precisión y hora, y coordina cancelación, errores y muestras. La revisión se fija a `@capacitor/geolocation` 8.2.6. |
| Representación | `map.component.ts` integra Leaflet 1.9.4, icono accesible, anillo de precisión, zona y polilínea. El proveedor solicita únicamente las teselas HTTPS visibles. `@types/leaflet` 1.9.23 comprueba el contrato TypeScript. |
| Proximidad | `geofence.ts` valida coordenadas y radio y hace los cálculos en metros. Las transiciones se confirman únicamente con muestras suficientemente concluyentes. |
| Movimiento | `motion.service.ts` escucha `accel` con `@capacitor/motion` 8.0.1. Registra valores finitos y señala si incluyen gravedad. El listener específico se retira al detener, salir o pasar a segundo plano. |
| Android | Se amplían permisos de ubicación de primer plano a API 33+. Location usa los ajustes del sistema expuestos por el puente existente. Connect conserva su código de transporte y sus permisos de proximidad. |

La ubicación caduca como lectura actual tras 60 segundos o un error. El punto anterior queda como histórico. Al salir del módulo se invalida el resultado de operaciones pendientes. El identificador de seguimiento se libera aunque el puente lo devuelva después de Detener. La ruta conserva hasta 1.000 puntos de presentación en memoria y filtra muestras de precisión mayor que 50 m, saltos extremos y desplazamientos inferiores a su umbral de incertidumbre.

El mapa requiere red para teselas nuevas. Las coordenadas dependen de los proveedores Android. La app declara su identidad con el sufijo de User-Agent en Capacitor y mantiene el comportamiento de caché HTTP del WebView. No incorpora descarga masiva. La zona, la ruta y la ubicación de sesión permanecen en memoria y quedan fuera de AP4, Connect y respaldos. El módulo no ofrece estacionamientos persistentes en esta revisión. Los vehículos de demostración proceden del catálogo ficticio existente.

La cartografía externa recibe las solicitudes de las zonas y niveles de zoom consultados y datos de conexión. Las pruebas usan una zona pública de Santo Domingo. El acelerómetro corresponde al teléfono. Las posiciones y cambios del sensor virtual llegan al APK a través de Android.

- [Geolocation v8](https://capacitorjs.com/docs/v8/apis/geolocation)
- [Motion v8](https://capacitorjs.com/docs/v8/apis/motion)
- [Leaflet 1.9.4](https://leafletjs.com/reference-1.9.4.html)
- [Política de teselas OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/)
- [Controles del emulador Android](https://developer.android.com/studio/run/emulator-extended-controls?hl=es-419)
