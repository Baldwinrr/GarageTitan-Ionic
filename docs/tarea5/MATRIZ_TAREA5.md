# Matriz de Tarea 5 · GarageTitan Ionic Evolución 1.5.0

## Controles del APK firmado

Los números siguen el orden solicitado para esta intervención. Android 17/API 37 ARM64 en dos AVD aislados. Las comprobaciones instrumentadas y las pruebas sobre el grupo Wi-Fi Direct se rotulan individualmente.

| N.º | Control | Resultado | Evidencia |
|---:|---|---|---|
| 1 | Inicio simultáneo | Aprobado | Ambos AVD en modo `qtwindow`, arranque e instalación comprobados. |
| 2 | Disponibilidad de Wi-Fi Direct | Aprobado | Imagen API 37, capacidades nativas e interfaces P2P. |
| 3 | Permisos concedidos y denegados | Aprobado | Diálogo de Android, bloqueo de Connect y búsqueda habilitada al conceder. |
| 4 | Descubrimiento del receptor | Aprobado | Listado y nombre que informa Android. |
| 5 | Invitación | Aprobado | Diálogo del sistema capturado en primera conexión. |
| 6 | Aceptación de invitación | Aprobado | Se pulsó **Connect** en B. Algunas reconexiones de Android recuperaron el emparejamiento conocido. |
| 7 | Consentimiento de aplicación | Aprobado | **Aceptar conexión** en B precedió el envío. |
| 8 | Grupo P2P | Aprobado | Android identificó propietario y cliente, con IP P2P y listas ADB reverse vacías. |
| 9 | Envío efectivo | Aprobado | El emisor confirmó y el receptor recibió la ficha del Mazda. |
| 10 | Vista previa | Aprobado | Nombre y 42,600 km visibles en B. |
| 11 | Importación | Aprobado | **Importar copia** y **Ver mi garaje**. Nueva recepción disponible tras volver a Connect. |
| 12 | Confirmación al emisor | Aprobado | «Ficha importada en el dispositivo receptor» en A. |
| 13 | Persistencia | Aprobado | Ficha visible en B después de cerrar y reabrir el proceso en tres corridas. |
| 14 | Prevención de duplicados | Aprobado | Reenvío real devolvió duplicado. Las unitarias cubrieron cambios de nombre y odómetro y vehículos diferentes con los mismos campos. |
| 15 | Rechazo | Aprobado | B pulsó **Rechazar ficha** y ambos recibieron el resultado. |
| 16 | Cancelación | Aprobado | **Cancelar conexión**, estado «Sesión cerrada» y grupo desmontado. |
| 17 | Vencimiento y recuperación | Aprobado | Búsqueda sin receptor y nueva búsqueda con B disponible. La reconexión posterior permitió importar. |
| 18 | Trama inválida en transporte nativo | Aprobado en instrumentación | Sockets Android en loopback contra `DirectSession`. Longitud cero, negativa y sobre límite, JSON inválido, UUID inválido y kilometrajes fuera de rango. Ninguna llegó a vista previa. |
| 19 | Interrupción en tránsito | Aprobado | Escenario instrumentado con cierre a mitad de trama. En P2P real se apagó Wi-Fi tras llegar a la vista previa y B conservó el garaje vacío. |
| 20 | Revocación durante la sesión | Aprobado | Al revocar la red local, Android cerró el proceso y retiró el grupo. Al reabrir, Connect bloqueó nuevas recepciones hasta volver a autorizar. |
| 21 | Pérdida del acuse y reenvío | Aprobado | A quedó pausado antes de que B importara. B guardó la ficha. Se reinició A sin reanudar el proceso anterior y el reenvío P2P devolvió duplicado. |
| 22 | Liberación de recursos | Aprobado | Se confirmó el cierre del grupo en ambos AVD después de importación, rechazo, cancelación e interrupción. |
| 23 | Repetibilidad | Aprobado en Android | Tres corridas con almacenamiento de app independiente. La evaluación visual de OBS se registra aparte. |
| 24 | Claro y oscuro | Aprobado | Capturas nativas de Connect en ambos temas y contraste calculado de 6,27:1 a 12:1 en los seis pares comprobados. |
| 25 | Accesibilidad y fuente ampliada | Parcial | Connect revisado al 130 % y al 200 %, y en vista amplia con panel lateral. Android vinculó TalkBack con feedback hablado y expuso **Preparar recepción** como botón. Pendiente la verificación auditiva y de navegación completa con TalkBack. |
| 26 | Regresión | Aprobado | TypeScript, ESLint, Angular, 19 unitarias TS, 1 JVM, 22 Playwright, Gradle, Lint sin incidencias y 5 instrumentadas. |

**Resultado técnico ampliado: 25/26.** El control 25 queda parcial. La evaluación de la grabación con OBS se consigna aparte.

## Cotejo de Unidad V

| Requisito transcrito | Estado | Evidencia |
|---|---|---|
| Investigación de las tres tecnologías | Completado | [Investigación](INVESTIGACION_TAREA5.md), guía docente y referencias primarias. |
| Características, ventajas, desventajas y limitaciones | Completado | Apartados separados de Classic/BLE, NFC y Wi-Fi Direct en la investigación. |
| Cuadro de seis criterios | Completado | [Cuadro comparativo](CUADRO_COMPARATIVO.md), distingue velocidades nominales y rendimiento efectivo. |
| Descripción general de GarageTitan | Completado | Perfil de la aplicación en [Arquitectura](ARQUITECTURA.md). |
| Objetivo y beneficios | Completado | La práctica evita transcribir la ficha y conserva el control de ambos garajes. |
| Funciones principales | Completado | Inventario funcional en [Arquitectura](ARQUITECTURA.md). |
| Boceto actualizado | Completado | [SVG](BOCETO_CONNECT.svg) y [descripciones](BOCETO_CONNECT.md). |
| Integración tecnológica | Completado | Wi-Fi Direct en el APK. La consigna transcrita permite una o varias tecnologías. |
| Interacción estable | Completado en Android virtual | Tres transferencias de inicio a fin y recuperación tras corte. Pruebas físicas y observación con OBS aparte. |
| Evidencias del diseño y funcionamiento | Completado | [Inventario de originales seleccionados](INVENTARIO_EVIDENCIAS.md) y [verificación del recorrido](evidencias/VERIFICACION.md). |
| Word vigente con portada institucional | Pendiente | El alcance de esta fase prepara insumos. El original de la consigna, RA oficial y NRC quedan por cotejar con material institucional. |
| Conclusión personal | Pendiente | La redactará el participante en la fase académica. |
| Video de hasta tres minutos con enlace funcional | Pendiente | Guía y preparación técnica disponibles. El participante graba y verifica el vínculo. |

Los archivos Word, PDF y video elaborados en fases anteriores conservan su identidad y revisión. Esta auditoría usa la consigna reproducida en el encargo y la guía docente disponible en Descargas.

El cotejo muestra los requisitos individualmente. Para conservar la comparación histórica de 10 puntos, características, ventajas y limitaciones pertenecen al control de investigación. Descripción, objetivo, beneficios y funciones pertenecen al mismo control académico.

## Comparación con el diagnóstico del 4 de diciembre

Un punto por criterio aprobado. Los parciales quedan fuera del numerador. Se conservan los mismos 48 puntos del diagnóstico. La tabla técnica de 26 filas desglosa las comprobaciones exigidas para esta intervención y se informa aparte.

| Indicador | Diagnóstico | 1.5.0 | Base del resultado |
|---|---:|---:|---|
| Implementación | 8/9 · 88,9 % | 9/9 · 100 % | Puente y permisos, descubrimiento, grupo, consentimiento, protocolo, guardado, acuse, identidad estable e identificación y recuperación. |
| Validación | 12/15 · 80,0 % | 14/15 · 93,3 % | Los 12 casos del diagnóstico más trama inválida y corte/revocación. Pendiente repetibilidad observada en las ventanas capturadas por OBS. |
| Diseño y UX | 6/7 · 85,7 % | 6/7 · 85,7 % | Accesos, datos, permisos, selección/consentimiento, resultados y temas. Fuente ampliada y panel lateral comprobados. El recorrido completo con TalkBack sigue parcial. |
| Documentación | 5/7 · 71,4 % | 6/7 · 85,7 % | Investigación, cuadro, arquitectura, evidencia, recorrido y boceto. Pendiente Word integrado dentro de la fase académica. |
| Cumplimiento académico | 5/10 · 50,0 % | 7/10 · 70,0 % | Suma la evidencia de interacción estable en Android virtual y el boceto de esta versión. Pendientes Word, conclusión personal y video con enlace. |
| **Global** | **36/48 · 75,0 %** | **42/48 · 87,5 %** | Suma de los cinco indicadores. |

La transferencia virtual usa el grupo Wi-Fi Direct de Android. Una evaluación física entre fabricantes, con radio real y medición de alcance, queda documentada aparte. Esta matriz es de avance y no representa la calificación institucional.
