# Inventario académico AP4 · GarageTitan Ionic Evolución 1.4.0

El ZIP de cierre conserva cuatro raíces y 53 archivos. Los 38 archivos del ZIP original se verificaron antes de generar esta revisión. El APK, el ZIP de fuentes y las primeras once capturas conservan identidad con el original. La aplicación corresponde a la etiqueta local `v1.4.0`, commit `def6c6853e0b8b5ca68875a892db028e77980497`. El repositorio público base está disponible y la revisión AP4 sigue pendiente de autorización.

| Ruta | Contenido y verificación |
|---|---|
| `detector_red/` | `network.service.ts`, `network-indicator.ts`, manifiesto Android, marco y CSS. El código coincide con el commit. `capturas/01-en-linea.png` y `02-sin-conexion.png` registran los estados reales del APK. |
| `modo_offline/` | `workspace-storage.ts`, `workspace/store.ts`, `sync.service.ts`, `protocol.ts`, tiendas de garaje y taller, configuración Android de red y `tools/ap4/receiver.mjs` bajo `codigo/`. `capturas/03-vehiculo-offline.png`, `04-mantenimiento-offline.png`, `05-cola-tras-reapertura.png` y `06-sincronizacion.png`. |
| `documentacion/` | `flujo.svg`, `FLUJO.md`, `CODIGO_COMENTADO.md`, `ARQUITECTURA.md` de cuatro párrafos, `AUDITORIA.md`, `MATRIZ.md`, `REPRODUCIR.md`, `REGRESION_NATIVA.md`, `INVENTARIO.md` e `IDENTIDAD.txt`. |
| `documentacion/capturas/` | `07-receptor-no-disponible.png`, `08-reintento-confirmado.png`, `09-tema-oscuro.png`, `10-tableta.png`, `11-receptor-sqlite.png`, `12-toma-sin-red.png`, `13-toma-pendiente.png`, `14-toma-confirmada.png`, `15-toma-receptor.png` y `16-restauracion-release.png`. Las imágenes 11 y 15 son capturas reales de Edge. Las demás son del Android emulado. |
| `documentacion/evidencias/` | Datos JSON del receptor, identidad de activos, prueba de migración, estados del ensayo release, auditoría del ZIP original y resumen de regresión. Los registros que se empaquetan usan datos ficticios. |
| `ENLACE_GITHUB.txt` | Incluye el repositorio público base y el commit local exacto. Antes de la entrega se requiere publicar con autorización y sustituir el aviso por el enlace público comprobado. |

El APK y el ZIP de fuentes se conservan en `output/AP4_1.4.0/`. El paquete académico de cierre y sus huellas están en `output/AP4_1.4.0_CIERRE/`. Los registros de toda la ejecución se conservan en `evidence/ap4/cierre-nativo/`. La guía `Guia_Conectividad_Ionic.pdf` no apareció en los archivos accesibles. El cotejo académico usa los requisitos recibidos y no representa validación ni calificación del profesor.
