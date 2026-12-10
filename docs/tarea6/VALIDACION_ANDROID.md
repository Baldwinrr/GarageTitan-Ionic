# Validación en Android · 1.6.0

**Perfil permanente** `GarageTitan_T6_Localizacion_API37`, teléfono Android 17/API 37, Google Play ARM64. El usuario puede iniciarlo desde Device Manager. La demostración utiliza el propietario del AVD, únicamente datos ficticios del catálogo GarageTitan y coordenadas de una zona pública. La APK 1.6.0 código 8 está firmada para prueba local con el certificado que tenía la APK 1.5.0.

## Ensayos y evidencia

| Ensayo | Resultado |
|---|---|
| Actualización | Se instaló 1.5.0, se cargó el catálogo ficticio y se actualizó con `adb install -r`. El Toyota RAV4 Hybrid 2019 y el historial local siguieron disponibles en 1.6.0. El APK final corresponde al commit productivo indicado en la auditoría. |
| GPS preciso | `adb emu geo fix` alimentó el proveedor de Android con el punto público 18.473760°, −69.883150°. El APK mostró 18.473758°, −69.883150°, y ±5 m en una lectura. |
| Aproximada y denegada | Diálogo real, denegación, permiso aproximado concedido y timeout del proveedor GPS en ese modo. En el AVD temporal se verificó además una lectura aproximada con `coarse` concedido, `fine` denegado y un proveedor de pruebas `fused` de Android. Se retiró el proveedor tras la lectura. |
| Revocación | Con rastreo activo se revocaron permisos. Android finalizó el proceso. Al reabrir con `USER_FIXED`, Location mostró **Abrir ajustes de la aplicación**. Se restauró el permiso preciso para el escenario final. |
| Mapa | Teselas reales, marcador, círculo de precisión, zoom y atribución. Al cortar Wi-Fi y datos Android, el APK mostró **Mapa sin conexión**. Después se restauró la conectividad. |
| Rastreo | 18 muestras del proveedor Android durante un ensayo de 39 s. El trayecto acumuló **403,9 m** tras ida y vuelta. A una distancia de **209,1 m** el estado fue **Fuera de la zona**. Se observaron salida, entrada y advertencia de precisión cerca del límite. |
| Cierre de seguimiento | Detener conservó el contador aunque se envió otro punto. El registro de Android muestra retirada del observador. Se comprobó inicio y detención inmediata, y ausencia de observadores al salir de la vista tras un inicio válido. |
| Errores de ubicación | Respuesta real de ubicación apagada desde el ajuste maestro de Android y timeout real durante el intento de proveedor aproximado. |
| Sensor | `adb emu sensor set acceleration` produjo muestras de Android y WebView. Motion mostró 2,50 / 3,00 / 8,90 m/s² en X/Y/Z, con gravedad. Se comprobó detención y ausencia de actualización al volver a cambiar el sensor. |
| Connect | APK firmado en dos AVD, grupo Wi-Fi Direct en `p2p-wlan0-0`, sin reenvío ADB en esta prueba. Invitación, consentimiento, vista previa y acuse en ambos dispositivos. El Toyota ficticio apareció después de reabrir en el receptor. |
| AP4 | En el AVD temporal se creó un **Nissan Versa 2020, 57.320 km** sin conexión. Permaneció **1 pendiente** al reabrir. Al volver a conectar, bajó automáticamente a **0 pendientes · Sincronización confirmada** y quedó en SQLite. El reenvío ADB correspondió solo al receptor AP4. |
| TalkBack y visual | Se comprobó servicio vinculado y árbol Android con botones enfocados por accesibilidad. Playwright y axe verificaron dos temas y adaptación en ancho de tableta, con fuente ampliada. La pronunciación de TalkBack queda pendiente de comprobación auditiva. |

Los controles oficiales de Android introdujeron señales virtuales en el sistema y el APK las leyó mediante Capacitor. Las pruebas nativas principales usaron la consola oficial del emulador. La importación GPX desde Extended Controls se ofrece como método alternativo documentado. ADB no mostró Android físico, de modo que quedan pendientes GNSS y movimiento físicos. API 24 se verificó como mínimo declarado en el manifiesto y en los requisitos de compilación. Solo se ejecutó la APK en API 37.

Para probar con un teléfono, instala el APK si el certificado es compatible, concede ubicación desde **Obtener ubicación**, usa un punto público y recorre una distancia superior a 150 m con Location a la vista. Vuelve a la zona para confirmar la transición. En **Sensores**, rota o desplaza suavemente el equipo y comprueba los ejes. Cierra ambas sesiones y comprueba que cesan sus lecturas.
