# GarageTitan Ionic Evolución 1.3.1

La auditoría de la versión 1.3.0 produjo el parche estable 1.3.1. Rama `estable/evolucion-1.3.1`, identificador Android `com.garagetitan.ionic.evolution`. Se mantuvo la compatibilidad de datos y se conservó la revisión 1.3.0 en Git mediante una etiqueta local. El respaldo de código se identifica por la rama [estable/evolucion-1.3.1](https://github.com/Baldwinrr/GarageTitan-Ionic/tree/estable/evolucion-1.3.1) y la etiqueta `v1.3.1`. El `main` público y el tag `v1.2.0` de AP3 siguen en sus referencias originales.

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

## Resultado verificable

| Indicador | Criterios cerrados | Porcentaje |
|---|---:|---:|
| Progreso global verificable | 44/47 | 93,6 % |
| Implementación funcional | 23/23 | 100 % |
| Paridad funcional verificada | 22/23 | 95,7 % |
| Validación | 12/14 | 85,7 % |
| Diseño y UX | 7/7 | 100 % |
| Conservación académica | 3/3 | 100 % |

Se calcula con `python3 tools/progress-evolution.py`. Los criterios de API 24 y voz integrada se incorporaron a la validación y permanecen parciales. Conservación académica califica las entregas preservadas y sus regresiones.

## Comprobaciones de la entrega

- 15 pruebas unitarias TypeScript, una JVM, tres comprobaciones instrumentadas Android y 20 recorridos Playwright. Lint informó cero incidencias en debug y release. Pruebas ejecutadas en API 37 y comprobación de arranque en API 24 oficial ARM64.
- El APK de entrega se compiló como release, sin depuración, y se firmó con la clave local de pruebas para poder actualizar 1.3.0 en este Mac. Se instaló y verificó por SHA-256. Los 63 archivos del paquete web coinciden con la compilación Angular.
- Se guardó y abrió el PDF generado en Android. La prueba larga produjo 35 servicios en cinco páginas. Se confirmó restauración ZIP en SAF, cancelación, rechazo por integridad y persistencia de datos tras reinstalación.
- Se verificaron los cuatro gestos, cámara virtual, acelerómetro, notificación programada, dictado en español dominicano, accesibilidad y vista ancha 1280 × 800 CSS. Los datos existentes se conservaron al actualizar la aplicación. El catálogo para instalaciones vacías ofrece diez fichas PDF ficticias adicionales.
- Tamaño inicial de Angular de 870,07 a 845,48 kB. Mediana de actividad en el mismo AVD de 429 ms (1.3.0 debug) a 416 ms (1.3.1 debug), cinco arranques por compilación. La versión release registró 145 ms en cinco arranques, medida de actividad con configuración diferente.
- El AVD API 24 con WebView 52.0.2743.100 instala y abre la actividad hasta el mensaje de actualización del motor. Los módulos completos se comprobaron en API 37.
- Quedan Wi-Fi Direct con un equipo par, modelo integrado de voz, WebView compatible en API 24, Drive autenticado y pruebas físicas. El registro de TalkBack conserva señal de salida sin evaluación de inteligibilidad.
- Las verificaciones de integridad de código Kotlin, entregas anteriores, APK y ambos emuladores AP3 se guardan en `evidence/auditoria-131/`.

Consulta [la auditoría final](docs/evolucion/AUDITORIA_FINAL.md), [la matriz de cierre](MASTER_ROADMAP.md) y [cómo abrir esta edición](docs/evolucion/INICIO.md).

Los artefactos locales se identifican en `output/SHA256SUMS-1.3.1.txt`. El repositorio contiene fuentes y catálogo ficticio, excluyendo capturas de esta auditoría, archivos exportados y material de firma.
