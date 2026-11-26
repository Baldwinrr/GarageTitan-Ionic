# GarageTitan Ionic Evolución 1.3.0

Rama local `desarrollo/paridad-ionic`. Origen público `main` en `3286d30ebaa5d2ebe4da300deb0afbf61a6e1958`, etiqueta académica `v1.2.0`. La rama incluye los ajustes visuales locales de AP3 como punto de partida y tiene su propio identificador Android `com.garagetitan.ionic.evolution`.

## Funciones disponibles

| Pantalla | Funciones |
|---|---|
| Inicio | Vehículo principal y foto, odómetro, gastos del mes, servicios y avisos con accesos al registro correspondiente. |
| Mi garaje | Datos completos, edición, historial, portada, archivo y reactivación, eliminación confirmada, menú de pulsación larga y compartir ficha. |
| Servicios | Historial y filtros por vehículo, categoría, búsqueda, fechas y orden. Registro, edición, adjuntos, próxima fecha o km, dictado, carrusel por movimiento, refresco y eliminación por deslizamiento. |
| Combustible | Registros de tanque lleno y carga parcial, estación, litros, coste y kilometraje. |
| Gastos y consumo | Períodos, distribución, barras mensuales, categorías, consumo L/100 km y coste por km entre lecturas comparables. |
| Planes y documentos | Intervalos y próxima intervención, vencimientos, avisos agrupados y adjuntos PDF y de imagen. |
| Galería | Fotografía por vehículo, selección de portada, cámara Android y visor con pinch y controles manuales. |
| Configuración | Sistema/claro/oscuro, avisos Android, PDF de historial, ZIP, restauración con confirmación, créditos y catálogo ficticio optativo. |
| GarageTitan Connect | Ficha breve, verificación nativa de compatibilidad y permisos Wi-Fi Direct. El recorrido con un segundo equipo queda pendiente. |
| Perfil académico, Lenguajes y Definiciones | Pestañas y acordeones existentes. Menú lateral en teléfono y Split Pane en vista ancha. |

Consulta [la matriz](MASTER_ROADMAP.md), [la arquitectura](docs/evolucion/TECNOLOGIA.md) y [las instrucciones de apertura](docs/evolucion/INICIO.md). `python3 tools/progress-evolution.py` calcula las métricas sobre la matriz y comprueba la existencia de evidencias de los controles aprobados.

## Validación de la compilación

- 14 pruebas unitarias TypeScript, una prueba JVM de inicialización y 18 recorridos Playwright.
- Android debug firmado e instalado en `GarageTitan_Ionic_Evolucion_QA_API37`; release compilada sin firma de publicación. 0 errores de Lint y 7 advertencias sobre recursos de plantilla, atributo Android condicionado a la API y versiones de Gradle/AppCompat.
- Android verificó los 4 gestos, modos claro/oscuro, base persistida, galería, inclinación virtual, PDF, exportación y restauración con SAF, cámara emulada y aviso periódico. La vista ancha de Android usó 1280 × 800 píxeles CSS en el mismo AVD y se restableció al formato de teléfono.
- Arranque en frío en Android API 37: mediana de 398 ms en cinco mediciones de actividad, sin representar una prueba de rendimiento físico. TalkBack activo, controles expuestos en el árbol Android y salida PCM capturada durante navegación. La inteligibilidad de la locución no fue evaluada.
- El reconocedor del sistema en es-DO devolvió una transcripción de voz sintética al micrófono virtual. El borrador recibió 2 500 pesos y 96 000 km. En el modo integrado durante esta prueba, el flujo virtual dejó de consumir el audio y no hubo transcripción. El modelo integrado y el dispositivo físico permanecen pendientes.
- Google Drive requiere un proveedor y una cuenta configurada en el ambiente que se use para la prueba. No se utilizó la cuenta de los AVD académicos. La restauración ZIP de Ionic usa su versión de formato propia.
- Wi-Fi Direct fue revisado hasta la ficha y el permiso de proximidad en este AVD. Se requiere un segundo Android compatible para validar entrega y confirmación en la edición 1.3.0.
- Verificación SHA-256 de 279 archivos protegidos con cero cambios. Incluye código Kotlin, entrega final nativa, proyecto Ionic académico, entregas, datos y APK de AP3, y las configuraciones de ambos AVD académicos. Las comprobaciones Android se ejecutaron en un AVD nuevo con la imagen ya instalada del SDK.

El APK instalable, el ZIP del código y sus huellas se guardan en `output/`. Los registros y capturas auténticas están en `evidence/`.
