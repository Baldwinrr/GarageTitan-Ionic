#!/bin/bash
set -euo pipefail

root=$(cd -- "$(dirname -- "$0")/.." && pwd)
sdk=${ANDROID_HOME:-"$HOME/Library/Android/sdk"}
adb="$sdk/platform-tools/adb"
emulator="$sdk/emulator/emulator"
avd=GarageTitan_Ionic_Evolucion_QA_API37
apk="$root/output/GarageTitan-Ionic-1.3.0-debug.apk"
app=com.garagetitan.ionic.evolution
serial=

if [[ ! -x "$adb" || ! -x "$emulator" || ! -f "$apk" ]]; then
  echo "Comprueba el Android SDK y el APK indicado en las instrucciones de GarageTitan Ionic 1.3.0."
  exit 1
fi

while read -r current state; do
  [[ -n "$current" ]] || continue
  if [[ "$current" == emulator-* ]]; then
    name=$("$adb" -s "$current" emu avd name 2>/dev/null | head -1 | tr -d '\r' || true)
    if [[ "$name" == "$avd" && "$state" == device ]]; then
      serial=$current
    else
      echo "Cierra el otro emulador de Android antes de abrir GarageTitan Ionic Evolución."
      exit 1
    fi
  fi
done < <("$adb" devices | awk 'NR>1 && NF>=2 { print $1, $2 }')

if [[ -z "$serial" ]]; then
  if ! "$emulator" -list-avds | grep -Fxq "$avd"; then
    echo "Falta el emulador $avd. Selecciona un dispositivo Android en Android Studio e instala el APK."
    exit 1
  fi
  serial=emulator-5560
  mkdir -p "$root/evidence"
  nohup "$emulator" @"$avd" -port 5560 -gpu host -feature -Vulkan -cores 4 -memory 4096 -no-snapshot > "$root/evidence/avd-inicio-local.log" 2>&1 < /dev/null &
fi

for ((attempt = 0; attempt < 90; attempt++)); do
  if [[ $("$adb" -s "$serial" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true) == 1 ]]; then
    "$adb" -s "$serial" install -r "$apk"
    "$adb" -s "$serial" shell wm dismiss-keyguard
    "$adb" -s "$serial" shell am start -n "$app/com.garagetitan.ionic.MainActivity"
    exit 0
  fi
  sleep 2
done
echo "Android aún no terminó de arrancar. Revisa la ventana del emulador y ejecuta de nuevo este archivo."
exit 1
