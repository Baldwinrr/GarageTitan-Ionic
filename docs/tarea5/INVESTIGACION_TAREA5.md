# Unidad V · Conectividad entre dispositivos

## Bluetooth Classic y Bluetooth Low Energy

Bluetooth funciona en la banda de 2,4 GHz. **Classic** usa BR/EDR y perfiles que definen el intercambio entre dispositivos. Sirve para audio, accesorios y flujos sostenidos. **BLE** favorece intercambios breves con períodos de reposo. Un periférico anuncia su presencia y un central puede descubrirlo y conectarse. El modelo GATT organiza datos en servicios y características con operaciones de lectura, escritura y notificación.

Classic aprovecha perfiles ya disponibles y admite transferencias sostenidas, con más consumo en escenarios de actividad continua. BLE reduce la energía necesaria para sensores, cerraduras y wearables. El caudal útil depende de la capa física, el tamaño del paquete, los intervalos y la compatibilidad. Un enlace móvil BLE requiere permisos y gestión de conexión. Dos teléfonos necesitan resolver central y periférico, y el segundo debe poder anunciar y alojar un servidor GATT.

La guía del facilitador explica escaneo, lectura, escritura y notificaciones con el plugin comunitario. Su rama 8.x corresponde a Capacitor 8 y se limita al rol central BLE. Android 12 y posteriores distinguen permisos de escaneo, conexión y publicidad. Cuando la app no deriva ubicación, Android prevé condiciones para declarar ese uso y limitar permisos. La Web Bluetooth API también actúa como central y requiere un navegador compatible, contexto seguro y una selección aprobada por el usuario.

Referencias: [Bluetooth Low Energy en Android](https://developer.android.com/develop/connectivity/bluetooth/ble/ble-overview?hl=es-419), [permisos de Bluetooth](https://developer.android.com/develop/connectivity/bluetooth/bt-permissions?hl=es-419), [Bluetooth SIG](https://www.bluetooth.com/learn-about-bluetooth/tech-overview/), [plugin comunitario](https://github.com/capacitor-community/bluetooth-le), [Web Bluetooth](https://developer.chrome.com/docs/capabilities/bluetooth).

## NFC

NFC usa 13,56 MHz y acoplamiento de campo cercano. Un teléfono puede leer o escribir una etiqueta, y algunas modalidades permiten emular una tarjeta. Las etiquetas pasivas pueden tomar energía del lector. NDEF define una estructura común para registros como texto o enlaces. Estas características sirven para identificar objetos, iniciar un acceso, abrir una ficha, aprovisionar dispositivos o pagar con mecanismos adicionales.

Acercar el equipo reduce el esfuerzo para iniciar la interacción y limita contactos accidentales. A cambio, exige proximidad, alineación y hardware compatible. La capacidad de la etiqueta y el tiempo de contacto limitan la transferencia. La proximidad por sí sola no autentica ni cifra el mensaje. Para una etiqueta vehicular convendría guardar un identificador opaco y resolverlo en una instalación autorizada.

La guía usa ejemplos de lectura y escritura NDEF con un plugin Cordova. Capacitor admite varios plugins Cordova con límites de compatibilidad. Para una fase futura es posible evaluar un plugin mantenido para la versión instalada y comprobar la etiqueta real en Android. Core NFC también ofrece lectura y escritura NDEF en dispositivos iOS compatibles. La imagen de Android Emulator usada en esta práctica carece de NFC.

Referencias: [NFC en Android](https://developer.android.com/develop/connectivity/nfc?hl=es-419), [NFC Forum](https://nfc-forum.org/learn/NFC-technology/), [Core NFC](https://developer.apple.com/documentation/corenfc), [plugins Cordova en Capacitor](https://capacitorjs.com/docs/plugins/cordova).

## Wi-Fi Direct

Wi-Fi Direct descubre equipos compatibles y crea un grupo local sin un punto de acceso externo. Un equipo actúa como propietario y el otro se conecta como cliente. Android ofrece `WifiP2pManager` para descubrir, conectar, consultar el grupo y cerrarlo. Las aplicaciones pueden intercambiar datos por sockets usando la dirección del propietario. Sirve para compartir archivos, impresión y comunicación local entre instalaciones.

Tiene capacidad para transferir más datos que una etiqueta NFC y permite utilizar protocolos IP. Descubrir, negociar y mantener un grupo consume energía y requiere administrar permisos, roles, errores y cancelaciones. La velocidad real depende de la radio, del canal, de interferencias y del tiempo de formación del grupo. Con SDK de destino 37, Android exige permiso de red local para los sockets IP locales sujetos a esa protección.

**Elección para GarageTitan Connect.** El flujo necesita que dos instalaciones Android se reconozcan, confirmen la conexión y entreguen una ficha con acuse. Wi-Fi Direct ya satisface ese modelo mediante las APIs nativas y permite verificar la entrega y la persistencia sin cuentas ni un servidor. Bluetooth Classic, BLE y NFC se investigaron. Esta revisión implementa y prueba Wi-Fi Direct como única tecnología práctica.

Referencias: [Wi-Fi Direct en Android](https://developer.android.com/develop/connectivity/wifi/wifip2p?hl=es-419), [permiso de red local](https://developer.android.com/privacy-and-security/local-network-permission?hl=es-419), [Wi-Fi Direct entre emuladores](https://developer.android.com/studio/run/emulator-networking-interconnect).

## Material de la asignatura

*Guía de Bluetooth, NFC y Transferencia de Datos en Ionic*, Programación de Dispositivos Móviles, ISW-307, período 2026-32. Facilitador Joan Manuel Gregorio Pérez. Apartados A–F para permisos, BLE, GATT y NDEF, y apartado G para RFID frente a NFC. La guía permite contrastar la tecnología, mientras que la comparación de esta entrega incluye también Wi-Fi Direct. La redacción oficial del RA y el NRC no aparecen en las 13 páginas de la guía.
