# Grabación de Tarea 5 · GarageTitan Ionic Evolución 1.5.0

**Objetivo:** mostrar el recorrido real de una ficha por Wi-Fi Direct en menos de tres minutos. Usa el emisor a la izquierda y el receptor a la derecha. En ambos Android se mantiene abierta la app firmada 1.5.0.

## Abrir y reponer

Los dos AVD se llaman `GarageTitan_T5_Emisor_API37` y `GarageTitan_T5_Receptor_API37`. Desde la raíz de GarageTitan Ionic Evolución:

```sh
zsh tools/tarea5/preparar-grabacion.sh
```

El comando arranca los perfiles de Tarea 5 si están cerrados, verifica sus nombres y el APK, restablece exclusivamente los datos de GarageTitan en esos perfiles y prepara ambas pantallas. El emisor queda en **Mi garaje** con **Mazda CX-5 2020 · 42,600 km**. El receptor queda en **Mi garaje** vacío. Los dos permisos de red quedan concedidos. Conserva separados los perfiles AP3 y AP4.

Puedes iniciarlos también en Device Manager. Tras una toma, asegúrate de cerrar ambas sesiones de Connect. En B, ve a **Mi garaje → Eliminar** junto al Mazda y confirma. Mantén la ficha de A si conserva el nombre y kilometraje correctos. Si se editó la ficha, vuelve a ejecutar el comando. Si el reconocimiento de pantalla de macOS falla al preparar el entorno, abre **Mi garaje** en ambos. En A, usa **Añadir vehículo** e introduce el nombre Mazda CX-5 2020 y el kilometraje `42600`. Pulsa **Guardar vehículo** y comprueba que se muestre **42,600 km**. En B, comprueba que se lea **Añade tu primer vehículo para iniciar el registro**.

## Composición en OBS

Prepara las dos ventanas de Android visibles antes de empezar. En este Mac se creó la colección de escenas **GarageTitan Tarea 5**. El emisor está a la izquierda y el receptor a la derecha. Comprueba en OBS que ambas ventanas entren completas y el texto se lea. Si hace falta encuadrarlas, usa una fuente **Captura de Pantalla de macOS** por dispositivo, con el método **Captura de ventana**, y selecciona la ventana de cada AVD. Mantén la zona inferior libre para **Importar copia** y **Ver mi garaje**.

## Recorrido

| Tiempo objetivo | Acciones reales |
|---|---|
| **0:00–0:24** | Presenta el propósito de Connect. Muestra el **Mazda CX-5 2020 · 42,600 km** en el emisor y el garaje vacío en el receptor. |
| **0:24–0:45** | En A, pulsa **Compartir ficha** en la tarjeta del Mazda. En B, pulsa **GarageTitan Connect → Preparar recepción**. Cuando aparezca **Equipo listo**, usa el nombre Wi-Fi Direct que muestra B. |
| **0:45–1:15** | En A, pulsa **Buscar dispositivos** y toca la fila **Seleccionar receptor** bajo el nombre de B. En el ensayo apareció `Android_05pO`. Si el nombre cambia, usa el que indique B bajo **Nombre en Wi-Fi Direct**. En B, acepta el diálogo **Connect** o **Conectar** de Android si aparece. Después, en la app pulsa **Aceptar conexión**. |
| **1:15–1:40** | En A, confirma que se lee **Enlace directo establecido** y pulsa **Confirmar envío**. En B, muestra **Vista previa de la ficha** y señala nombre y **42,600 km**. |
| **1:40–2:10** | En B, pulsa **Importar copia**. En A, señala **Ficha importada en el dispositivo receptor**. En B, pulsa **Ver mi garaje**. |
| **2:10–2:40** | Muestra el Mazda guardado en B y concluye indicando qué datos se compartieron y cómo el receptor decidió guardar una copia. |

Las fases de revisión pueden adelantarse si la conexión se establece rápido. Tras **Aceptar conexión**, confirma el envío pronto, porque el receptor espera la ficha hasta **35 segundos**. Desde que se prepara el grupo hay hasta **125 segundos** para completar la negociación y el consentimiento inicial. El receptor dispone de **55 segundos** para revisar una oferta ya recibida.

## Ensayo realizado

El recorrido se ejecutó con los dos AVD en modo ventana y con pausas programadas para la explicación, durante **2 min 40 s**. El grupo y consentimiento quedaron listos a los **40,5 s**, la vista previa apareció a los **49,8 s**, el acuse llegó a los **72,7 s** y el vehículo se vio en el garaje a los **86,6 s**. El resto del tiempo se reservó al cierre. El registro se conserva en `EVIDENCIAS/Registros/ensayo-cronometrado.log`. El escritorio de macOS estaba bloqueado durante el ensayo. Queda pendiente revisar la composición simultánea y la fluidez en OBS con el escritorio desbloqueado.

## Si hay que repetir un paso

- **Sin receptores:** comprueba que B diga **Equipo listo**. Si venció, prepara B otra vez y pulsa **Buscar dispositivos** en A.
- **La invitación no aparece:** Android puede reaprovechar un emparejamiento conocido. Si B muestra **Aceptar conexión**, continúa en ese botón.
- **Wi-Fi desactivado:** actívalo y usa **Volver a comprobar** en Connect. Si Android revocó el permiso, concédelo desde el aviso o desde **Ajustes de la aplicación**.
- **Acuse perdido:** comprueba el garaje B antes de reiniciar. Un reenvío con la misma identidad devuelve duplicado si ya se guardó. Para filmar una importación nueva, repón el receptor vacío.
- **Cambio de pantalla:** conserva ambas apps al frente en sus ventanas. La app cancela sesiones que se dejan atrás.
