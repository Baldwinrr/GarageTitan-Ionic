# Regresión nativa AP4 · 29 de noviembre de 2026

Android API 37 ARM64 en AVD aislado. APK firmado `1.4.0`, código `6`, mínimo declarado API 24. El SHA-256 del APK instalado coincide con el artefacto `f96cc0310fc5c8bbb8167ab6204bf0a4808a45aefe9af6baae7bf5aec2131168`. Los recorridos que necesitan DevTools corren sobre un APK debug con los mismos 66 activos Capacitor. El resto del código productivo sigue en la etiqueta local `v1.4.0`, commit `def6c68`. Las evidencias nuevas se guardan en `evidence/ap4/cierre-nativo/`.

| Comprobación | Ejecución y resultado |
|---|---|
| Migración 1.3.1 → 1.4.0 | Dos exportaciones Android release antes y después de instalar 1.4.0 encima de 1.3.1. Son idénticos `data.json`, 10 fotos y 10 adjuntos. El catálogo conservó 10 vehículos, 13 servicios, 30 repostajes, 10 planes y 10 documentos. |
| Mantenimiento offline | APK firmado, modo avión de Android con Wi-Fi y datos móviles desactivados. Se registró Cambio de filtro de aire para Hyundai Tucson 2021. El JSON del receptor se mantuvo idéntico y la cola sobrevivió al cierre del proceso. |
| Reconexión | APK firmado, 0 pendientes y acuse automático. Una lectura independiente de SQLite comprobó una sola fila de mantenimiento, vinculada al único vehículo. En la vista web del receptor también aparece la fila. |
| PDF de historial | APK firmado y guardado desde el selector Android. Se abrió y revisó visualmente el archivo A4. Incluye tres servicios del Toyota RAV4 Hybrid 2019 y un total de DOP 14,170.00. |
| ZIP y restauración | APK firmado, exportación y confirmación desde SAF. La vista previa informó 10 autos, 13 servicios, 30 repostajes, 10 fotos y 10 adjuntos. La app informó Copia restaurada. En debug se repitió el ciclo y se verificó la cancelación. Los casos de ZIP corrupto y contenido alterado pasaron en Playwright. |
| Pantallas y cálculos | Android debug, 30 repostajes, filtro de tres del RAV4, 10 consumos L/100 km, 10 planes y 10 documentos. En Android también se confirmaron alta, edición, relectura y borrado de vehículo, mantenimiento, repostaje, plan y documento. Playwright revalidó gastos por intervalo e historial anual. |
| Adjuntos y cámara | Android debug, se adjuntó un PDF mediante el selector, se verificó al reabrir y se retiró con confirmación. La cámara emulada produjo un JPEG, almacenado y releído desde Galería. |
| Gestos AP3 y sensor | Android debug, long-press en RAV4, pull-to-refresh, swipe con borrado de un mantenimiento ficticio y cancelación en otro caso, pinch ida y vuelta a 100 %. La calibración y el cambio de registro se verificaron mediante el sensor virtual. |
| Menú, Split Pane y accesibilidad | Menú Android móvil y panel lateral persistente en Servicios y Planes a 1280 × 800 CSS. Android vinculó TalkBack con feedback hablado y expuso Inicio, Abrir navegación y Tema oscuro. Playwright volvió a comprobar ambos temas, Axe, teclado y fuente ampliada. |
| Recordatorios | Android debug, trabajo periódico programado y notificación visible al ejecutarlo con JobScheduler. Se verificó la desactivación. El primer intento consultó el trabajo antes de que Android terminara de programarlo. |
| GarageTitan Connect | Android debug, ficha del RAV4 con 96,240 km, solicitud de proximidad, denegación explicada y búsqueda habilitada tras conceder. El botón de envío no apareció sin un par conectado. La transferencia e importación con un segundo Android siguen pendientes. |
| Dictado | Se abrió el proveedor nativo y fue posible volver a la entrada manual. La sonda de Android informó cero modelos locales instalados. Quedan pendientes la transcripción de esta revisión y su comprobación física. |

## Herramientas y alcance

- TypeScript, ESLint, Angular de producción, 17 pruebas unitarias TypeScript, 1 prueba JVM, 22 Playwright en Edge después de corregir el ingreso de texto del arnés, 2 instrumentadas de la suite contra el APK exacto. Lint Android debug y release sin incidencias. La primera ejecución Playwright quedó en 21/22 y se conserva con la repetición de 4/4 del caso afectado.
- No se repitieron Android API 24, Drive con cuenta personal, háptica física ni una calificación de inteligibilidad de TalkBack. El acuse en Android se verificó con la aplicación en primer plano. Las capturas del receptor proceden de Edge y muestran filas reales.
- V20 conserva el estado parcial hasta cerrar el recorrido completo anterior, incluida la transferencia Connect. Se conserva el denominador original.
