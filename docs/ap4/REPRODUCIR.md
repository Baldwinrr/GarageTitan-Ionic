# Reproducir la demostración AP4

## Estado listo para grabar

El recorrido parte de **Inicio**, con **En línea**, **0 pendientes** y el Hyundai Tucson 2021 de **69 400 km**. El receptor debe indicar un vehículo y cero mantenimientos. La ventana del emulador está a la izquierda y la página del receptor en Edge a la derecha. Al grabar, muestra primero el teléfono y cambia al receptor al final. Actualiza la página con **⌘R** para ver la fila recién guardada.

## Si necesitas reabrir el entorno

Abre dos ventanas de Terminal en la raíz de GarageTitan Ionic Evolución. Usa solo el AVD **GarageTitan - Celular de desarrollo**. Su identificador interno es `Medium_Phone_API_37.0`. Cierra los AVD de AP3 si estuvieran encendidos. Arranca el emulador desde la primera terminal.

```sh
SDK="$HOME/Library/Android/sdk"
EMU="$SDK/emulator/emulator"
ADB="$SDK/platform-tools/adb"
SERIAL=emulator-5554
"$EMU" -avd Medium_Phone_API_37.0 -port 5554 -no-snapshot -gpu host -feature -Vulkan
```

En la segunda terminal inicia el receptor con Node 24.22.3. Mantén abierto el proceso mientras grabas.

```sh
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
mkdir -p .cache/ap4/grabacion
node --version
node tools/ap4/receiver.mjs .cache/ap4/grabacion/preparada.sqlite
```

Desde cualquier terminal libre en la misma raíz ejecuta estos comandos después de arrancar Android. Usa el identificador que devuelva `adb devices -l` si Device Manager abrió el AVD en otro puerto. El APK debe indicar `versionName=1.4.0` y `versionCode=6`. En ese AVD, el usuario Android **GarageTitan** (ID **10**) está reservado para la grabación. Los datos del propietario quedan en el usuario **0**.

```sh
ADB="$HOME/Library/Android/sdk/platform-tools/adb"
SERIAL=emulator-5554
APP=com.garagetitan.ionic.evolution
"$ADB" devices -l
"$ADB" -s "$SERIAL" emu avd name
"$ADB" -s "$SERIAL" shell getprop sys.boot_completed
"$ADB" -s "$SERIAL" shell dumpsys package "$APP" | grep -E 'versionCode|versionName'
"$ADB" -s "$SERIAL" reverse tcp:4384 tcp:4384
"$ADB" -s "$SERIAL" shell pm list users
"$ADB" -s "$SERIAL" shell am switch-user 10
"$ADB" -s "$SERIAL" shell am get-current-user
"$ADB" -s "$SERIAL" shell am start --user 10 -W -n "$APP/com.garagetitan.ionic.MainActivity"
open http://127.0.0.1:4384/
```

Si Android aún cambia de usuario, espera a ver ID `10` y repite la apertura. Si falta la aplicación, instala el APK auditado con `"$ADB" -s "$SERIAL" install -r "output/SEMANA_4_FINAL/GarageTitan-Ionic-1.4.0.apk"`. Hazlo solo en el celular de desarrollo. Para habilitar el mismo paquete en el usuario de grabación ejecuta `"$ADB" -s "$SERIAL" shell cmd package install-existing --user 10 "$APP"`. En **Configuración** debe estar activo **Activar laboratorio AP4**, con **Receptor disponible**. Usa el ficticio **Hyundai Tucson 2021**, de **69400 km**, y comprueba **0 pendientes**, **Vehículos (1)** y **Mantenimientos (0)** antes de grabar. Si tuviste que preparar una toma nueva, crea ese vehículo en **Mi garaje → Añadir vehículo** mientras estás en línea. El puerto reenviado enlaza la app y el receptor. Solo se sincronizan altas del laboratorio. [Vista del receptor](http://127.0.0.1:4384/).

## Recorrido · 3 minutos

| Tiempo | Acciones |
|---|---|
| 0–30 s | Preséntate en **Inicio** y señala **En línea**. Explica que GarageTitan guarda el historial de taller por vehículo. |
| 30–90 s | Baja dos veces los ajustes rápidos de Android. Activa **Modo avión** y apaga Wi-Fi y datos móviles si siguen activos. Vuelve a GarageTitan y señala **Sin conexión** y el aviso. Sal de modo avión, activa Wi-Fi si hiciera falta y muestra el regreso a **En línea**. Al terminar el bloque activa de nuevo el modo avión. |
| 90–180 s | Abre **Servicios → Nuevo servicio**. En **Vehículo** selecciona **Hyundai Tucson 2021**. Escribe **Cambio de filtro de aire** en **Concepto**. Deja la fecha de hoy, oculta el teclado y desliza dentro del formulario hasta **Guardar servicio**. Señala el registro y **1 pendiente**. Desactiva el modo avión, vuelve a la app y espera **0 pendientes · Sincronización confirmada** sin pulsar reintento. Cambia a la ventana del receptor, actualiza con **⌘R** y muestra **Mantenimientos (1)** con el concepto, la fecha y el Tucson. |

Estos comandos permiten ensayar mediante ADB.

```sh
"$ADB" -s "$SERIAL" shell cmd connectivity airplane-mode enable
"$ADB" -s "$SERIAL" shell svc wifi disable
"$ADB" -s "$SERIAL" shell svc data disable
# Después de guardar y mostrar el pendiente
"$ADB" -s "$SERIAL" shell cmd connectivity airplane-mode disable
"$ADB" -s "$SERIAL" shell svc wifi enable
"$ADB" -s "$SERIAL" shell svc data enable
curl -fsS -H 'x-garagetitan-lab: 1' http://127.0.0.1:4384/registrations
```

## Restablecer entre tomas

En el usuario **10**, cuando la app indique **0 pendientes**, detén el receptor con **Ctrl+C**. Inicia otro archivo SQLite con `node tools/ap4/receiver.mjs ".cache/ap4/grabacion/toma-$(date +%Y%m%d-%H%M%S).sqlite"`. En la app, elimina exclusivamente el Tucson ficticio creado para la toma desde **Mi garaje** y confirma. Esto retira su mantenimiento local. Crea el Tucson de nuevo con el laboratorio activo y en línea. Su nuevo identificador permite que el mantenimiento se relacione con el receptor vacío. Confirma **1 vehículo y 0 mantenimientos** antes de comenzar. Los SQLite anteriores quedan disponibles como evidencia. Si hay pendientes, reconecta al receptor de esa toma y espera el acuse antes de cambiar de archivo.

Para cerrar el entorno, detén el receptor con **Ctrl+C**, vuelve al propietario con `"$ADB" -s "$SERIAL" shell am switch-user 0` y cierra el emulador.

El ensayo con el APK firmado confirmó el cambio Android del sistema, el mantenimiento pendiente tras cerrar y reabrir, y una fila relacionada en SQLite. Las capturas están en `docs/ap4/evidencias/` y dentro de las tres carpetas del ZIP académico. La partición de tres minutos es el guion. El ensayo técnico se hizo por etapas. El máximo del video es **4 minutos** y su nombre es `AP4_Rodriguez_Baldwin.mp4`.
