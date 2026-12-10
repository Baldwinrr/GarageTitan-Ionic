# Matriz de Tarea 6 · 1.6.0

Se mantienen los seis controles de implementación, los 28 de validación, los seis de diseño, los ocho de documentación y los seis académicos de la [línea base](DIAGNOSTICO_TAREA6.md). Los ensayos complementarios se documentan fuera del denominador. Un parcial no suma.

| ID | Requisito funcional | Resultado |
|---|---|---|
| I1 | Ubicación actual, latitud, longitud y precisión | Aprobado en Android |
| I2 | Leaflet y OpenStreetMap con marcador | Aprobado en Android |
| I3 | Rastreo mediante watchPosition y detención | Aprobado en Android |
| I4 | Denegación, GPS desactivado y ausencia de lectura | Aprobado en Android |
| I5 | Geofencing geométrico con Haversine | Aprobado en Android y unitarias |
| I6 | Acelerómetro mediante Capacitor Motion | Aprobado en Android |

| ID | Control | Evidencia | Estado |
|---|---|---|---|
| V01 | Posición por API | Coordenadas Android y `dumpsys location` | Aprobado |
| V02 | Latitud y longitud | 05, lectura precisa | Aprobado |
| V03 | Precisión y hora | 05, ±5 m y fecha | Aprobado |
| V04 | Actualización manual | Repetición real con Android y captura 05 | Aprobado |
| V05 | Leaflet | 06, teselas reales en WebView | Aprobado |
| V06 | Marcador y precisión | 06 y 11 | Aprobado |
| V07 | Desplazamiento, zoom y centrado | 06, prueba de zoom en Android y recorrido Playwright | Aprobado |
| V08 | Atribución | © OpenStreetMap visible en 06 y 11 | Aprobado |
| V09 | Inicio watchPosition | 09, proveedor Android activo | Aprobado |
| V10 | Múltiples muestras | 10, `rastreo-nativo.log` | Aprobado |
| V11 | Marcador y ruta | 10–11, cambio de posición y polilínea | Aprobado |
| V12 | Detención | `rastreo-nativo.log`, observador retirado y contador fijo | Aprobado |
| V13 | Liberación de observadores | Inicio y detención inmediatos, y vuelta a Inicio con registro vacío | Aprobado |
| V14 | Permisos y revocación | Diálogo, denegación, precisa, aproximada por proveedor Android de prueba, `USER_FIXED` y revocación durante rastreo | Aprobado |
| V15 | Ubicación apagada | 15 y recuperación de una lectura | Aprobado |
| V16 | Ausencia de posición o timeout | 04, timeout del proveedor Android | Aprobado |
| V17 | Precisión insuficiente | Advertencia cerca del límite con la señal virtual y prueba unitaria | Aprobado |
| V18 | Mapa sin internet | `errores-nativos.log`, red de Android desactivada y restablecida | Aprobado |
| V19 | Haversine | Unitarias de referencias, entradas inválidas y antimeridiano | Aprobado |
| V20 | Dentro | 08, 0 m al centro | Aprobado |
| V21 | Fuera | 12, 209,1 m a centro de radio 150 m | Aprobado |
| V22 | Entrada y salida | 12–13, ruta del proveedor Android | Aprobado |
| V23 | Límite y radio | Unitarias y advertencia del APK cerca del límite | Aprobado |
| V24 | Acelerómetro | Motion en WebView Android, estado sin muestras en web | Aprobado |
| V25 | Ejes | 17–18, variación desde sensor Android | Aprobado |
| V26 | Detención del sensor | Estado detenido tras cambiar de nuevo el sensor | Aprobado |
| V27 | Regresión 1.5.0 | 25 unitarias TS, 24 Playwright, una JVM, seis instrumentadas y migración conservada. Dictado es-ES sin modelo local instalado en el AVD | Aprobado para el alcance de suites |
| V28 | AP4 y Connect | Alta offline y sincronización confirmada en SQLite. Wi-Fi Direct entre dos APK 1.6.0 con importación y acuse | Aprobado |

| ID | Evidencia académica | Estado |
|---|---|---|
| A1 | ZIP completo de fuentes compilables | Preparado |
| A2 | Publicación o acceso al profesor para Tarea 6 | Pendiente de autorización |
| A3 | Mínimo seis capturas auténticas | Preparadas 14, en resolución original |
| A4 | Video definitivo de 2–3 minutos | Pendiente |
| A5 | Word o PDF académico | Pendiente |
| A6 | Portada y datos oficiales | Pendientes guía, RA y NRC de la Unidad VI |

| Grupo | Resultado | Criterio pendiente |
|---|---:|---|
| Implementación | 6/6 · 100 % | — |
| Validación | 28/28 · 100 % | Controles comparables. Compatible en ejecución demostrada en API 37. |
| Diseño y UX | 5/6 · 83,3 % | Accesibilidad auditiva de TalkBack. Se completaron navegación adaptativa, mapa, seguimiento, zona y sensores/errores. |
| Documentación | 7/8 · 87,5 % | Cotejo institucional de guía, RA y NRC. |
| Cumplimiento académico | 2/6 · 33,3 % | Publicación, video, informe y portada oficial. |
| **Global** | **48/54 · 88,9 %** | Suma de los grupos sin ponderación. |

Fuera de la matriz original se comprobó la actualización de 1.5.0 a 1.6.0, la identidad binaria del APK, la correspondencia de activos web y la persistencia de la ficha Connect tras reabrir. El estacionamiento persistente, el giroscopio, las pruebas físicas y el dictado hablado completo no se declaran aprobados.
