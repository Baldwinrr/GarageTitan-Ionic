# Verificación de las evidencias de Unidad V

Las capturas muestran el APK firmado 1.5.0, código Android 7, ejecutado en dos instancias independientes ARM64 de Android 17/API 37. El SHA‑256 del APK extraído de ambos dispositivos coincide con el artefacto local. Se conservan los PNG completos de 720 × 1280 y los nombres originales. La tabla del inventario resume 14 de las 129 capturas del respaldo local. La conexión establecida y el botón **Confirmar envío** aparecen en una misma toma.

## Grupo y resultados

- La evidencia visual contiene búsqueda, selección, invitación de Android, consentimiento en GarageTitan, vista previa, importación, acuse, garaje y reapertura. Los registros independientes de Android mostraron `groupFormed: true`, un cliente y un propietario, e interfaces `p2p-wlan0-0` en ambos extremos. El envío recorrió ese grupo. Las listas de redireccionamiento ADB estuvieron vacías.
- La segunda conexión intentó importar la misma identidad estable. La respuesta **El receptor ya tiene esta ficha** se mostró en el emisor. Los casos separados de rechazo y cancelación confirmaron el resultado y la retirada del grupo.
- Para interrumpir **antes del guardado**, después de ver la ficha y antes de pulsar **Importar copia** se apagó Wi-Fi en el emisor. La vista previa se perdió, el grupo se cerró y el receptor conservó el garaje vacío. La reconexión posterior permitió importar.
- En el caso de **acuse perdido después del guardado**, se pausó por consola el emulador emisor cuando el receptor ya tenía la vista previa. La consola informó que el emisor estaba detenido. Mientras seguía pausado, el receptor pulsó **Importar copia** y mostró el Mazda en su garaje. El emisor se cerró sin reanudar el proceso que esperaba el acuse. Al arrancarlo de nuevo y reenviar la misma ficha, la respuesta fue duplicado. Así se verificaron el guardado y la deduplicación aun cuando el proceso emisor original no pudo recibir el resultado.

## Alcance de las pruebas

Se comprobaron en emuladores arranque, permisos, grupo P2P, envío, persistencia, rechazo, duplicados, revocación, interrupción y recuperación. La prueba instrumentada de tramas inválidas se ejecutó con sockets nativos en loopback. La validación física del alcance y de distintas implementaciones de Wi-Fi Direct sigue pendiente. El protocolo de aplicación comprueba estructura, límites e integridad con SHA‑256. Usa TCP dentro del grupo, sin TLS ni autenticación criptográfica del interlocutor. El consentimiento y la autorización para importar son pasos explícitos de la aplicación.
