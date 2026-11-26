# GarageTitan Ionic — Auditoría inicial de paridad

Base pública `v1.2.0` (3286d30), contrastada con la revisión visual local del APK AP3 (SHA-256 `9f0b23587acc6a345f48391b86678fc5ca8667531705c55ab62629385ea4f498`). La rama parte de esa revisión local. En Kotlin, las rutas de la tabla son relativas a `app/src/main/java/com/garagetitan/`; en Ionic, a `src/app/` salvo indicación.

| ID | Función auditada y fuente Kotlin | Estado Ionic 1.2.0 y fuente | Cierre exigido |
|---|---|---|---|
| P01 | Panel, ficha prioritaria y agregados · ui/Screens.kt HomeScreen/WideHome | Inexistente · main.ts redirige al perfil académico | Inicio dependiente de datos, selección primaria y accesos |
| P02 | Vehículo completo · data/Models.kt Vehicle, ui/Forms.kt | Parcial · pages/garage.ts, data/vehicles.ts guardan solo nombre/km | Campos completos, ficha y edición |
| P03 | Archivo, eliminación y relaciones · GarageScreen/GarageRepository | Parcial · pages/garage.ts bloquea eliminación con servicios o fotos | Archivo recuperable, confirmación, integridad |
| P04 | Servicio completo y edición · Forms.kt MaintenanceForm | Parcial · pages/services.ts solo título/fecha/vehículo y creación/eliminación | Categoría, km, importe, taller, notas, próximo mantenimiento y edición |
| P05 | Historial y filtros · Screens.kt HistoryScreen | Parcial · pages/services.ts filtro por vehículo desde enlace | Filtros de fecha/categoría, detalle y totales |
| P06 | Repostajes · Models.kt FuelEntry, Forms.kt FuelForm, GarageRepository | Inexistente | Registrar, editar y borrar litros, coste, carburante, estación, fecha y km |
| P07 | Consumo entre llenos · domain/Rules.kt consumption | Inexistente | Agrupar parciales, evitar cálculo sin intervalo completo o con carburantes mezclados |
| P08 | Gastos y gráficos · domain/Rules.kt expenses, StatsScreen | Inexistente | Sumar importes enteros, filtrar periodos, reflejar composición |
| P09 | Planes y vencimientos · ScheduleForm, domain/Rules.kt due | Inexistente | Planes editables, base y próximo servicio por fecha o km |
| P10 | Avisos en segundo plano · platform/ReminderWorker.kt | Inexistente | Preferencia, permiso, reprogramación y exclusión de archivados |
| P11 | Documentos y fechas · DocumentForm, DocumentsScreen | Inexistente | Registro, búsqueda, vencimientos, edición |
| P12 | Adjuntos privados · Attachment, MediaPicker, PrivateFiles | Inexistente | Imágenes/PDF con límites, propietario, vista y extracción consentida |
| P13 | Galería y portada · Vehicle.photo, MediaPicker y HistoryScreen | Parcial · pages/gallery.ts fotos por vehículo, formato 1 MiB; zoom propio | Mantener zoom, añadir portada y cámara sin permisos amplios |
| P14 | Informe PDF de historial · platform/HistoryPdf.kt, PdfScreen | Inexistente | Exportación paginada de ficha y servicios con total |
| P15 | ZIP verificable · platform/BackupService.kt, utility BackupScreen | Inexistente | Exportar/importar, rechazo de corrupción, confirmación, persistencia transaccional |
| P16 | Selector SAF, compartir y proveedores · BackupShare.kt / BackupScreen | Inexistente en Ionic para copias; comparte ficha por Connect | Abrir/crear mediante SAF, conservar alternativas web; proveedor externo condicionado |
| P17 | Dictado regional con revisión · platform/SpeechSession.kt, domain/VoiceParser.kt | Inexistente | Resultado editable, costes/km reconocibles, alternativa manual |
| P18 | Cámara y archivos · ui/Forms.kt MediaPicker, platform/PrivateFiles.kt | Limitaciones técnicas · gallery.ts usa input de archivo sin flujo Android explícito | Resultado de Activity, validación, manejo de cancelación |
| P19 | Acelerómetro, calibración e interacción háptica · TiltSensor, TiltFilter, SelectionHaptics y ui/GarageApp.kt | Inexistente | Interacción reproducible y estado cuando el sensor falta; validación física por separado |
| P20 | Preferencias, tema, formato y vehículo primario · Models.kt Preferences; UtilityScreens SettingsScreen | Parcial · theme.service.ts sistema/claro/oscuro por alternador | Selección explícita, preferencia primaria, avisos y estado conservado |
| P21 | Persistencia, restricciones y migración · GarageDatabase, GarageRepository | Parcial · GarageStore y WorkshopStore en claves independientes | Unidad atómica, estricta integridad, importar legados sin pérdida |
| P22 | Accesibilidad y layout adaptable · Theme.kt/Screens.kt/Ui.kt | Parcial · frame.ts, navigation.ts, a11y y responsive base | Axe, teclado, escala, foco, panel visible en tableta, lector y ejemplos reales |
| P23 | Connect, permisos y compartir ficha · plataforma Android de ambas ediciones | Completa para el alcance de AP3 · connect.service.ts, pages/connect.ts, GarageConnectPlugin.kt | Mantener protocolo, versión, permisos, selección e importación |
| I01 | Perfil, lenguajes y acordeones académicos · exclusiva Ionic | Completa · tabs.ts, pages/profile.ts, pages/catalog.ts | Conservar rutas, componentes y pruebas |
| I02 | Swipe, pull-to-refresh, pinch, long-press y menú dual · exclusiva Ionic como conjunto AP3 | Completa en AP3 · pages/{services,garage,gallery}.ts, ap3/ | Conservar gestos, estados alternativos y panel IonSplitPane |

Persistencia anterior: `garagetitan-ionic-vehicles-v1`, `garagetitan-ionic-workshop-v1`, `garagetitan-ionic-theme`. La auditoría no convierte datos ficticios en registros personales. API y AVD de la evolución se prueban separadamente; el APK, base académica, publicación y emuladores de AP3 permanecen independientes.
