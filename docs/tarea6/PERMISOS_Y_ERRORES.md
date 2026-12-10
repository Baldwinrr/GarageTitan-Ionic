# Permisos y recuperación

- **Obtener ubicación** solicita acceso solo cuando se usa la función. Android puede conceder precisa, aproximada o ninguna. La app etiqueta el permiso y muestra la precisión numérica entregada por el proveedor.
- **Permiso denegado** permite solicitar de nuevo cuando Android lo admite. El bloqueo persistente ofrece **Abrir ajustes de la aplicación**. Al regresar se reevalúa el acceso previamente usado.
- **Servicios de ubicación desactivados** usa el contrato del plugin y ofrece **Abrir ajustes de ubicación**. Timeout y posición no disponible muestran sus propios mensajes y permiten reintentar.
- **Mapa sin conexión** se basa en el estado de red. El error de teselas se señala por separado. Los valores previamente leídos conservan su hora y se distinguen de una lectura actual.
- **Acelerómetro no disponible** aparece si WebView no entrega muestras finitas dentro del intervalo de espera. El controlador no fabrica lecturas.
- El manifiesto declara `ACCESS_FINE_LOCATION` y `ACCESS_COARSE_LOCATION` en primer plano. `NEARBY_WIFI_DEVICES` mantiene `neverForLocation` para GarageTitan Connect. No se declara `ACCESS_BACKGROUND_LOCATION`.

[Permisos de ubicación en Android](https://developer.android.com/develop/sensors-and-location/location/permissions) · [Códigos de Capacitor Geolocation](https://capacitorjs.com/docs/v8/apis/geolocation#errors)
