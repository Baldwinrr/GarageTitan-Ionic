# Detección, guardado local y sincronización

```mermaid
flowchart TD
    start["Abrir o volver a GarageTitan"] --> detect["Consultar Capacitor Network y observar cambios"]
    detect --> indicator["Mostrar En línea o Sin conexión"]
    user["Guardar alta ficticia"] --> validate["Validar vehículo o mantenimiento"]
    validate --> local["Ionic Storage confirma registro y cola en IndexedDB"]
    local --> online{"¿En línea, en primer plano y laboratorio activo?"}
    detect --> online
    online -->|"No"| pending["Conservar la cola y mostrar pendientes"]
    pending -->|"Regreso o reconexión"| online
    online -->|"Sí"| send["Enviar la primera alta con su identificador estable"]
    send --> persist["El receptor valida y persiste en SQLite"]
    persist --> ack{"¿Acuse válido para esa alta?"}
    ack -->|"Sí"| remove["Retirar de la cola y mostrar la confirmación"]
    ack -->|"No"| waitRetry["Conservar. Reintentar fallos transitorios o mostrar conflicto"]
    waitRetry --> online
```

El flujo confirma primero la escritura local y después evalúa la conexión. El receptor solo confirma una escritura persistida. Si el mismo alta llega otra vez, devuelve el acuse guardado y conserva una sola copia.
