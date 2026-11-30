# HEI · Preparación de conectividad en Ionic

## Consultar la red y escuchar sus cambios

`Network.getStatus()` devuelve una promesa con el estado que informa el dispositivo en ese momento. GarageTitan lo usa al arrancar y al volver a primer plano. `Network.addListener('networkStatusChange', ...)` registra una función que recibe los cambios posteriores, como activar el modo avión o recuperar Wi-Fi. El servicio libera el listener cuando se destruye. El indicador de red y la disponibilidad del receptor se comprueban por separado. [Capacitor Network v8](https://capacitorjs.com/docs/apis/network).

## Guardado sin conexión

1. El usuario puede registrar y consultar el historial aunque el taller tenga poca señal.
2. Un alta confirmada localmente y su operación pendiente sobreviven al cierre de la aplicación. El envío puede reanudarse al recuperar la red sin volver a introducir la información.
3. La contrapartida es la complejidad de mantener una cola, asociar cada acuse y manejar reintentos o conflictos sin duplicar datos.

**Situación concreta.** En un estacionamiento subterráneo, el usuario anota un cambio de filtro de aire para el Hyundai Tucson. GarageTitan lo guarda y muestra un pendiente. Al recuperar la conexión con la app activa, espera el acuse del receptor antes de retirar el pendiente.

## Permisos de conectividad

`AndroidManifest.xml` declara qué capacidades puede usar la app. Los permisos sujetos a autorización en tiempo de ejecución requieren además la aprobación del usuario cuando corresponde. [Permiso de red local en Android](https://developer.android.com/privacy-and-security/local-network-permission?hl=es-419) · [Conexiones Wi-Fi Direct](https://developer.android.com/develop/connectivity/wifi/wifi-direct?hl=es-419).

| Permiso | Uso en GarageTitan |
|---|---|
| `INTERNET` | Abre conexiones de red. AP4 lo usa en el transporte HTTP hacia `127.0.0.1`, reenviado por ADB al receptor. Connect también usa sockets para el enlace directo. |
| `ACCESS_NETWORK_STATE` | Permite al complemento de Capacitor leer la conectividad y recibir cambios. |
| `ACCESS_LOCAL_NETWORK` | Declarado para la protección de redes locales de Android 17. El ensayo AP4 usa la dirección de lazo local. Su aprobación en tiempo de ejecución para un receptor en otra máquina de la LAN queda fuera del ensayo. |
| `ACCESS_WIFI_STATE` | Connect consulta el estado de Wi-Fi y condiciones del enlace directo. |
| `CHANGE_WIFI_STATE` | Connect lo declara para las operaciones Wi-Fi P2P que Android protege con ese permiso. |
| `NEARBY_WIFI_DEVICES` | Connect lo solicita en Android 13 o superior para trabajar con equipos cercanos. El manifiesto declara `neverForLocation`. |
| `ACCESS_FINE_LOCATION` y `ACCESS_COARSE_LOCATION` | Declarados hasta API 32 para compatibilidad con el descubrimiento Wi-Fi Direct en Android anteriores. Connect comprueba o solicita ubicación precisa en ese tramo. |

## Evidencia de instalación y sincronización

La instalación existente se comprobó con `npm ls --depth=0 @capacitor/network @ionic/storage` en GarageTitan Ionic 1.4.0. El resultado listó `@capacitor/network@8.0.1` y `@ionic/storage@4.0.0` sin errores. Después, `npx --no-install cap sync android` terminó con código 0 y registró `Found 2 Capacitor plugins for android`, `@capacitor/network@8.0.1` y `Sync finished`. El manifiesto de complementos Android incluye `com.capacitorjs.plugins.network.NetworkPlugin`. La práctica del APK verificó las transiciones de modo avión.

`Guia_Conectividad_Ionic.pdf` no se localizó en el proyecto, Descargas, Documentos, Escritorio ni en los adjuntos disponibles. La preparación se apoya en la consigna facilitada y las fuentes oficiales. El visionado de los videos queda a cargo del participante.
