# Lectura del código AP4

| Archivo | Qué observar |
|---|---|
| `src/app/ap4/network.service.ts` | `getStatus()` obtiene el estado al iniciar y al regresar. El contador de secuencia evita que una consulta atrasada sobrescriba un evento más reciente. Los dos listeners se liberan al destruir el servicio. |
| `src/app/ap4/network-indicator.ts` | Las señales muestran el estado de la red, el número de pendientes y la confirmación. El texto de red cambia independientemente del estado del receptor. |
| `src/app/ap4/workspace-storage.ts` | El controlador de Ionic Storage opera sobre la base IndexedDB que ya usa GarageTitan. Lee y guarda `current` en la misma transacción. Si la validación o la escritura falla, el motor aborta el cambio completo. |
| `src/app/workspace/store.ts` | La migración agrega metadatos a la instantánea existente. El identificador que ya generó el formulario viaja con el alta. La versión de edición del garaje se mantiene separada de los cambios de estado de la cola. |
| `src/app/ap4/sync.service.ts` | El vaciado es secuencial y requiere red validada y app activa. La cola conserva el alta si falta su acuse o falla el receptor. Los fallos transitorios aumentan el intervalo de reintento hasta 30 segundos. |
| `src/app/ap4/protocol.ts` | El contrato comparte validación entre cliente y receptor. El acuse debe coincidir en identificador, tipo y tener fecha válida. |
| `tools/ap4/receiver.mjs` | SQLite conserva las altas por identificador y valida la relación de los mantenimientos. Un reenvío idéntico devuelve el acuse guardado. Un identificador reutilizado con datos distintos recibe error. |
| `android/app/src/main/res/xml/network_security_config.xml` | Permite HTTP solo a `127.0.0.1` para el receptor del laboratorio. El resto del tráfico sigue con la política predeterminada de rechazo de HTTP configurada por la app. |
