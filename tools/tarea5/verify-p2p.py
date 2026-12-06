#!/usr/bin/env python3
"""Operate the signed Android UI via ADB input and OCR of genuine screenshots."""
import argparse
import hashlib
import json
import os
import re
import struct
import subprocess
import time
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

APP = "com.garagetitan.ionic.evolution"
MAIN = APP + "/com.garagetitan.ionic.MainActivity"
SDK = Path(os.environ.get("ANDROID_HOME", Path.home() / "Library/Android/sdk"))
PERMISSIONS = ("NEARBY_WIFI_DEVICES", "ACCESS_LOCAL_NETWORK")


def folded(text):
    return "".join(c for c in unicodedata.normalize("NFKD", text.lower()) if c.isalnum())


class Device:
    def __init__(self, serial, role, ocr, evidence):
        self.serial, self.role, self.ocr, self.evidence = serial, role, ocr, evidence
        name = self.adb("emu", "avd", "name").splitlines()[0].decode()
        if name != f"GarageTitan_T5_{role}_API37":
            raise RuntimeError(f"AVD incorrecto para {serial}: {name}")

    def adb(self, *args):
        return subprocess.check_output([SDK / "platform-tools/adb", "-s", self.serial, *args], timeout=35)

    def shell(self, *args):
        return self.adb("shell", *args).decode().strip()

    def png(self):
        return self.adb("exec-out", "screencap", "-p")

    def save(self, step, png=None):
        if step:
            (self.evidence / f"{step}-{self.role}.png").write_bytes(png if png is not None else self.png())

    def tap(self, x, y):
        self.shell("input", "tap", str(round(x)), str(round(y)))

    def wait(self, label, *, click=False, step=None, timeout=25, exact=False):
        start = time.monotonic()
        expected = tuple(map(folded, (label,) if isinstance(label, str) else label))
        texts = []
        while time.monotonic() - start < timeout:
            png = self.png()
            width, height = struct.unpack(">II", png[16:24])
            lines = json.loads(subprocess.check_output([self.ocr], input=png, timeout=15))
            texts = [line["text"] for line in lines]
            for line in lines:
                current = folded(line["text"])
                if any((current == part if exact else part in current) for part in expected):
                    self.save(step, png)
                    if click:
                        time.sleep(.6)
                        self.tap(line["x"] * width, line["y"] * height)
                    return line["text"]
            time.sleep(.35)
        self.save("FALLO-" + expected[0])
        raise RuntimeError(f"{self.role}: no apareció {label!r}. Pantalla: {texts}")

    def button(self, label, **options):
        return self.wait(label, click=True, **options)

    def open(self):
        self.shell("input", "keyevent", "KEYCODE_WAKEUP")
        self.shell("wm", "dismiss-keyguard")
        self.shell("settings", "put", "system", "screen_off_timeout", "600000")
        self.shell("am", "start", "-W", "-n", MAIN)
        self.wait("Inicio", exact=True, timeout=30)

    def garage(self):
        # The menu control is at 80% or 69% of screen width depending on the back button.
        self.tap(577, 94)
        self.button("Mi garaje", exact=True)
        self.wait("Vehículos guardados")

    def connect(self):
        self.button("GarageTitan Connect", exact=True)
        self.wait("Recibir ficha", exact=True)

    def reset(self, granted=True):
        assert self.shell("pm", "clear", APP) == "Success"
        if granted:
            for permission in PERMISSIONS:
                self.shell("pm", "grant", APP, "android.permission." + permission)
        self.open()
        self.garage()

    def group(self):
        status = self.shell("dumpsys", "wifip2p")
        return next((line for line in status.splitlines() if line.startswith("mWifiP2pInfo")), "")

    def await_group(self, formed):
        until = time.monotonic() + 12
        while time.monotonic() < until:
            current = self.group()
            if f"groupFormed: {str(formed).lower()}" in current:
                return current
            time.sleep(.4)
        raise RuntimeError(f"{self.role}: {self.group()}")


def seed(a):
    a.button("Añadir vehículo")
    a.wait("Kilometraje")
    a.shell("input tap 210 225; sleep 1; input text Mazda%sCX-5%s2020; input keyevent 61; "
            "sleep .6; input text 42600; input keyevent 4; sleep .8; input swipe 390 1100 390 336 650")
    a.button("Guardar vehículo")
    a.wait("Mazda CX-5 2020")


def prepare(a, b):
    with ThreadPoolExecutor(2) as workers:
        for result in workers.map(Device.reset, (a, b)):
            assert result is None
    seed(a)
    b.wait("Añade tu primer vehículo")


def permission_round(b):
    b.button("Conceder permiso")
    deny = ("Don’t allow", "No permitir")
    b.wait(deny, exact=True)
    b.button(deny, exact=True)
    b.wait("Permiso no concedido", step="permiso-denegado")
    b.button("Conceder permiso")
    allow = ("Allow", "Permitir")
    b.wait(allow, exact=True)
    b.button(allow, exact=True)
    b.wait("Preparar recepción")
    permissions = b.shell("dumpsys", "package", APP)
    assert all(f"android.permission.{key}: granted=true" in permissions for key in PERMISSIONS)


def pair(a, b, name):
    b.button("Preparar recepción", step=name + "-04-preparar")
    b.wait("Equipo listo", step=name + "-05-listo")
    a.button("Buscar dispositivos")
    a.button("Seleccionar receptor", step=name + "-06-descubrimiento")
    invitation = ("Connect", "Conectar")
    visible = b.wait((*invitation, "Aceptar conexión"), exact=True, timeout=35)
    if folded(visible) in map(folded, invitation):
        b.button(invitation, step=name + "-07-invitacion", exact=True)
    b.button("Aceptar conexión", step=name + "-08-consentimiento", exact=True, timeout=35)
    b.wait("Esperando la ficha")
    a.wait("Confirmar envío", step=name + "-09-conexion", timeout=20, exact=True)
    proof = {}
    for device, role in ((a, "false"), (b, "true")):
        group = device.await_group(True)
        address = device.shell("ip", "-br", "-4", "address", "show")
        p2p = [row for row in address.splitlines() if row.startswith("p2p")]
        assert "isGroupOwner: " + role in group and p2p
        assert not device.adb("reverse", "--list").strip()
        proof[device.role] = {"group": group, "interfaces": p2p}
    (a.evidence / f"{name}-red.json").write_text(json.dumps(proof, indent=2) + "\n")


def exchange(a, b, name, decision, outcome):
    pair(a, b, name)
    a.button("Confirmar envío", step=name + "-10-envio", exact=True)
    b.wait("Vista previa de la ficha")
    b.wait("42,600", step=name + "-11-vista-previa")
    b.button(decision, exact=True)
    a.wait(outcome, step=name + "-12-acuse")
    b.wait(outcome, step=name + "-13-resultado")
    a.await_group(False)
    b.await_group(False)


def identity(device, apk):
    remote = device.shell("pm", "path", APP).removeprefix("package:")
    actual = hashlib.sha256(device.adb("exec-out", "cat", remote)).hexdigest()
    assert actual == hashlib.sha256(apk.read_bytes()).hexdigest()
    assert "versionName=1.5.0" in device.shell("dumpsys", "package", APP)
    assert "android.hardware.wifi.direct" in device.shell("pm", "list", "features")
    return actual


def edge_cases(a, b):
    prepare(a, b)
    a.button("Compartir ficha", exact=True)
    a.button("Buscar dispositivos", exact=True)
    a.wait("No se encontraron receptores", step="vencimiento", timeout=28)
    b.connect()
    pair(a, b, "interrupcion")
    a.button("Confirmar envío", exact=True)
    b.wait("Vista previa de la ficha")
    a.shell("svc", "wifi", "disable")
    try:
        a.wait(("Se perdió el enlace", "Wi-Fi desactivado", "No llegó la confirmación"),
               step="enlace-interrumpido", timeout=22)
        b.wait(("El emisor salió del grupo", "Se perdió el enlace", "Se interrumpió la transferencia"),
               step="recepcion-interrumpida", timeout=22)
        a.await_group(False)
        b.await_group(False)
        b.tap(580, 94)
        b.wait("Añade tu primer vehículo", step="interrupcion-sin-guardar")
    finally:
        a.shell("svc", "wifi", "enable")
    until = time.monotonic() + 15
    while "Wifi is enabled" not in a.shell("cmd", "wifi", "status"):
        if time.monotonic() >= until:
            raise RuntimeError("Android aún no restableció Wi-Fi")
        time.sleep(.5)
    access = a.wait(("Volver a comprobar", "Buscar dispositivos"))
    if folded(access) == folded("Volver a comprobar"):
        a.button("Volver a comprobar", exact=True)
    a.wait("Buscar dispositivos", timeout=35)
    b.connect()
    exchange(a, b, "recuperacion", "Importar copia", "Ficha importada en el dispositivo receptor")
    print("Vencimiento, interrupción y reconexión con importación OK", flush=True)


def rehearsal(a, b):
    prepare(a, b)
    start = time.monotonic()

    def mark(event):
        print(f"{time.monotonic() - start:6.1f} s | {event}", flush=True)

    mark("Inicio: ambos garajes visibles en Android")
    time.sleep(24)
    a.button("Compartir ficha", exact=True)
    b.connect()
    mark("Emisor revisa la ficha; receptor abre Connect")
    pair(a, b, "ensayo")
    mark("Invitación, grupo Wi-Fi Direct y consentimiento")
    time.sleep(8)
    a.button("Confirmar envío", exact=True)
    b.wait("Vista previa de la ficha", step="ensayo-vista-previa")
    mark("Vista previa del nombre y kilometraje")
    time.sleep(21)
    b.button("Importar copia", exact=True)
    a.wait("Ficha importada en el dispositivo receptor", step="ensayo-acuse")
    mark("Importación y acuse")
    time.sleep(12)
    b.button("Ver mi garaje", exact=True)
    b.wait("Mazda CX-5 2020", step="ensayo-final")
    mark("Vehículo guardado; cierre de la explicación")
    time.sleep(max(0, 160 - (time.monotonic() - start)))
    mark("Fin")
    prepare(a, b)
    mark("Datos repuestos para una nueva toma")


def restart_sender(a, log_path):
    a.adb("emu", "kill")
    time.sleep(3)
    port = a.serial.removeprefix("emulator-")
    options = [
        SDK / "emulator/emulator", "-avd", "GarageTitan_T5_Emisor_API37",
        "-port", port, "-no-snapshot", "-gpu", "host", "-feature", "-Vulkan",
        "-no-boot-anim", "-no-audio", "-scale", "0.55",
    ]
    with (log_path / "arranque-emisor-acuse.log").open("w") as log:
        emulator = subprocess.Popen(options, start_new_session=True, stdin=subprocess.DEVNULL,
                                    stdout=log, stderr=subprocess.STDOUT)
    until = time.monotonic() + 95
    while time.monotonic() < until:
        if emulator.poll() is not None:
            raise RuntimeError("El emisor no pudo volver a arrancar")
        try:
            if a.shell("getprop", "sys.boot_completed") == "1":
                a.open()
                a.garage()
                return
        except subprocess.CalledProcessError:
            time.sleep(1)
            continue
        time.sleep(1)
    raise RuntimeError("El emisor no completó el arranque")


def receipt_loss(a, b):
    prepare(a, b)
    a.button("Compartir ficha", exact=True)
    b.connect()
    pair(a, b, "sin-acuse")
    a.button("Confirmar envío", exact=True)
    b.wait("Vista previa de la ficha")
    try:
        print("Emisor pausado antes de que el receptor confirme:", a.adb("emu", "avd", "pause").decode().strip(), flush=True)
        print(a.adb("emu", "avd", "status").decode().strip(), flush=True)
        b.button("Importar copia", exact=True)
        b.wait(("Ficha importada", "La ficha quedó guardada"), step="guardado-sin-emisor")
        b.button("Ver mi garaje", exact=True)
        b.wait("Mazda CX-5 2020", step="persistencia-sin-emisor")
    except Exception:
        a.adb("emu", "avd", "resume")
        raise
    restart_sender(a, a.evidence.parent / "validacion")
    a.wait("Mazda CX-5 2020")
    a.button("Compartir ficha", exact=True)
    b.connect()
    exchange(a, b, "reenvio-sin-acuse", "Importar copia", "El receptor ya tiene esta ficha")
    print("El receptor guardó con A pausado. Se reinició A sin recibir el acuse y el reenvío fue deduplicado.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--emisor", default="emulator-5580")
    parser.add_argument("--receptor", default="emulator-5582")
    parser.add_argument("--ocr", type=Path, required=True)
    parser.add_argument("--apk", type=Path, required=True)
    parser.add_argument("--evidence", type=Path, required=True)
    parser.add_argument("--runs", type=int, default=3)
    parser.add_argument("--prepare-only", action="store_true")
    parser.add_argument("--edge-cases", action="store_true")
    parser.add_argument("--rehearsal", action="store_true")
    parser.add_argument("--receipt-loss", action="store_true")
    args = parser.parse_args()
    args.evidence.mkdir(parents=True, exist_ok=True)
    a = Device(args.emisor, "Emisor", args.ocr, args.evidence)
    b = Device(args.receptor, "Receptor", args.ocr, args.evidence)
    print("APK instalado en ambos:", identity(a, args.apk), identity(b, args.apk), flush=True)
    if args.edge_cases:
        edge_cases(a, b)
        return
    if args.rehearsal:
        rehearsal(a, b)
        return
    if args.receipt_loss:
        receipt_loss(a, b)
        return
    if args.prepare_only:
        prepare(a, b)
        return
    with ThreadPoolExecutor(2) as workers:
        for number in range(1, args.runs + 1):
            start = time.monotonic()
            name = f"corrida-{number:02}"
            jobs = [workers.submit(a.reset), workers.submit(b.reset, number != 1)]
            for job in jobs:
                job.result()
            b.wait("Añade tu primer vehículo", step=name + "-01-vacio")
            seed(a)
            a.save(name + "-02-vehiculo")
            a.button("Compartir ficha", exact=True)
            a.wait("Datos a compartir", step=name + "-03-ficha")
            b.connect()
            if number == 1:
                permission_round(b)
            exchange(a, b, name, "Importar copia", "Ficha importada en el dispositivo receptor")
            b.button("Ver mi garaje", exact=True)
            b.wait("Mazda CX-5 2020", step=name + "-14-guardado")
            if number == 1:
                b.connect()
                b.wait("Preparar recepción", step="nueva-recepcion-tras-importar")
            b.shell("am", "force-stop", APP)
            b.open()
            b.garage()
            b.wait("Mazda CX-5 2020", step=name + "-15-reapertura")
            print(f"{name}: importación, acuse y reapertura OK ({time.monotonic() - start:.1f} s con restablecimiento)", flush=True)
        b.connect()
        exchange(a, b, "duplicado", "Importar copia", "El receptor ya tiene esta ficha")
        exchange(a, b, "rechazo", "Rechazar ficha", "El receptor rechazó la importación")
        b.button("Preparar recepción")
        b.wait("Equipo listo")
        b.button("Cancelar conexión", exact=True)
        b.wait("Sesión cerrada", step="cancelacion")
        b.await_group(False)
        print("Reenvío, rechazo y cancelación OK", flush=True)


if __name__ == "__main__":
    main()
