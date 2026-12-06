#!/bin/zsh
set -euo pipefail

cd "$(dirname "$0")/../.."
raiz=$PWD
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
adb="$ANDROID_HOME/platform-tools/adb"
emulador="$ANDROID_HOME/emulator/emulator"
apk="${1:-$raiz/output/TAREA_5_1.5.0/GarageTitan-Ionic-Evolucion-1.5.0.apk}"
trabajo="$raiz/.cache/tarea5"
mkdir -p "$trabajo"
test -r "$apk"
typeset -A seriales

buscar_avd() {
  local candidato nombre
  for candidato in ${(f)"$("$adb" devices | awk '$1 ~ /^emulator-/ {print $1}')"}; do
    nombre=$("$adb" -s "$candidato" emu avd name 2>/dev/null | head -1 | tr -d '\r' || true)
    if [[ "$nombre" == "$1" ]]; then
      printf '%s\n' "$candidato"
      return
    fi
  done
  return 0
}

for destino in Emisor:5580 Receptor:5582; do
  rol=${destino%:*}
  puerto=${destino#*:}
  serial=emulator-$puerto
  esperado="GarageTitan_T5_${rol}_API37"
  existente=$(buscar_avd "$esperado")
  if [[ -n "$existente" ]]; then
    seriales[$rol]=$existente
    continue
  fi
  conectado=$("$adb" -s "$serial" emu avd name 2>/dev/null | head -1 | tr -d '\r' || true)
  if [[ -n "$conectado" && "$conectado" != "$esperado" ]]; then
    printf 'El puerto %s pertenece a otro AVD: %s\n' "$puerto" "$conectado" >&2
    exit 1
  fi
  if [[ -z "$conectado" ]]; then
    "$emulador" -list-avds | grep -Fx "$esperado" >/dev/null
    nohup "$emulador" -avd "$esperado" -port "$puerto" -no-snapshot -gpu host \
      -feature -Vulkan -no-boot-anim -no-audio -scale 0.55 >"$trabajo/arranque-$rol.log" 2>&1 </dev/null &
    disown
  fi
  seriales[$rol]=$serial
done

for rol in Emisor Receptor; do
  serial=${seriales[$rol]}
  arrancado=false
  for intento in {1..100}; do
    estado=$("$adb" -s "$serial" get-state 2>/dev/null || true)
    if [[ "$estado" == device && "$("$adb" -s "$serial" shell getprop sys.boot_completed)" == 1 ]]; then
      arrancado=true
      break
    fi
    if [[ "$estado" == offline ]]; then
      "$adb" -s "$serial" reconnect >/dev/null 2>&1 || true
    fi
    sleep 1
  done
  [[ "$arrancado" == true ]]
  [[ "$("$adb" -s "$serial" emu avd name | head -1 | tr -d '\r')" == "GarageTitan_T5_${rol}_API37" ]]
  "$adb" -s "$serial" install -r "$apk"
done

swiftc tools/tarea5/Ocr.swift -o "$trabajo/ocr"
python3 tools/tarea5/verify-p2p.py --ocr "$trabajo/ocr" --apk "$apk" \
  --emisor "${seriales[Emisor]}" --receptor "${seriales[Receptor]}" \
  --evidence "$trabajo/preparacion" --prepare-only
printf 'En Mi garaje, el emisor tiene el Mazda CX-5 2020 y el receptor está vacío.\n'
