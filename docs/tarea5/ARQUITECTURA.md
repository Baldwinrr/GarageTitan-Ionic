# GarageTitan Connect · Arquitectura 1.5.0

## Contenido técnico para el informe

GarageTitan organiza vehículos, mantenimientos, costos, combustible, avisos, documentos y fotografías. El garaje trabaja con almacenamiento local y permite respaldo y restauración. Connect resuelve una necesidad puntual: entregar una ficha breve a otra instalación Android cercana, con control sobre qué se muestra y qué se guarda. Así se evita volver a escribir el nombre y el kilometraje y se mantiene cada garaje independiente.

Las funciones principales son el registro y la consulta del historial de vehículos, servicios y combustible, el cálculo de gastos y consumo, el seguimiento de planes de mantenimiento, el manejo de documentos y galería, la exportación de PDF y las copias ZIP. Connect añade el intercambio selectivo de una ficha y la confirmación de su importación.

| Componente | Responsabilidad | Archivo |
|---|---|---|
| Ionic y Angular | Acceso desde Mi garaje, roles, estado de sesión, vista previa y acciones visibles | `src/app/pages/connect.ts` |
| Capacitor | Puente tipado Android, permisos, operaciones y eventos de estado | `src/app/connect.service.ts` |
| Android y Kotlin | Descubrimiento, selección, grupo, información del dispositivo, cancelación y ciclo de vida | `android/app/src/main/java/com/garagetitan/ionic/connect/GarageConnectPlugin.kt` |
| Transporte | Un intercambio TCP hacia la dirección que Android reporta para el propietario del grupo | `DirectSession.kt` |
| Validación de protocolo | Tramas, límites, UTF-8, JSON estricto, identificador, kilometraje y resumen | `FichaWire.kt` |
| Identidad y persistencia | Detecta una importación repetida y guarda la copia en IndexedDB mediante Ionic Storage y una transacción de lectura y escritura | `src/app/data/connect.ts`, `src/app/garage.store.ts`, `src/app/ap4/workspace-storage.ts` |

## Recorrido

B abre **GarageTitan Connect** y prepara la recepción. Android crea el grupo de Wi-Fi Direct. A abre **Mi garaje**, selecciona el vehículo al pulsar **Compartir ficha**, revisa la cantidad de información que sale y busca el receptor. Selecciona el equipo indicado por su nombre Wi-Fi Direct. B autoriza la invitación del sistema y, dentro de Connect, pulsa **Aceptar conexión**. El botón **Confirmar envío** de A inicia el intercambio. B revisa la vista previa y decide si guarda o rechaza. El resultado devuelve a A el mismo identificador y uno de tres resultados: guardado, rechazado o duplicado.

## Ficha y compatibilidad

La oferta TCP utiliza el puerto 38741 sobre el grupo, un prefijo de longitud y un objeto JSON UTF-8 de protocolo v1. La trama se limita a 4,096 bytes y el cuerpo decodificado a 512. La ficha visible incluye nombre y odómetro. El encabezado añade un UUID estable, tipo y versión. El cuerpo en Base64 lleva un SHA-256. El receptor valida estructura, campos, tipos, cabeceras, hash y límites antes de publicar la vista previa. La app puede compartir nombres de 1 a 64 caracteres sin caracteres de control y odómetros de 0 a 9,999,999 km. No transmite placa, fotos, notas, archivos, gastos, historial ni cuentas.

En 1.5, los vehículos que ya tienen una clave UUID conservan esa identidad al compartir. Cuando la clave local es histórica y no es UUID, se asigna al vehículo un identificador Connect persistente al compartir por primera vez. Las copias importadas conservan la identidad original al reenviarse. Un cambio posterior de nombre u odómetro no genera otra copia. Vehículos diferentes con el mismo nombre y kilometraje siguen siendo diferentes. La importación es una copia y la app evita sobrescribirla al reenvío. Una ficha antigua recibida con un UUID de sesión de 1.4 puede requerir revisión manual al volver a compartir desde el origen, porque ese UUID no identifica de forma recuperable el vehículo de origen. Se mantiene el formato v1, pero el emparejamiento 1.4↔1.5 tiene su propio alcance de prueba.

## Seguridad y errores

- **Integridad.** SHA-256 detecta discrepancias entre el cuerpo y el resumen incluido. La comprobación no constituye una firma.
- **Autorización.** Android solicita permisos de proximidad y red según versión. El usuario escoge el equipo, acepta la invitación y acepta el intercambio. La copia exige una decisión separada.
- **Autenticación.** Se identifica el equipo con el nombre que informa Android y la sesión seleccionada. El protocolo de aplicación no autentica criptográficamente a ese interlocutor. En la lista no se muestra un sufijo MAC que el sistema pueda anonimizar.
- **Confidencialidad.** Se limita lo compartido a una ficha corta en el grupo P2P. El protocolo de aplicación no usa TLS. Se deben usar etiquetas descriptivas sin datos personales. Si se incorporan datos sensibles en el futuro, se necesitará una solución estándar y revisada de autenticación y cifrado.

Se comprueban permisos y estado durante la sesión. El grupo y los sockets se cierran al finalizar o cancelar. Android puede finalizar el proceso si el permiso se revoca. Si se interrumpe el intercambio tras conectar y no llega la respuesta, la UI explica que el emisor no puede saber si se guardó. El receptor conserva una copia que ya confirmó en almacenamiento. El reenvío de esa identidad permite obtener el resultado de duplicado sin otro alta.

## Material académico y alcance

La práctica usa datos ficticios y dos Android API 37 ARM64. El informe Word deberá combinar este contenido, el cuadro comparativo, el boceto y las evidencias de la revisión. El RA oficial y el NRC requieren un material institucional que los identifique. `ISW-307` es el código de asignatura que se ve en la guía. Los documentos elaborados anteriormente incluyeron el NRC 1191 y un RA descriptivo como referencia histórica, no como comprobante institucional.
