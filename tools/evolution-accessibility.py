#!/usr/bin/env python3
"""Recorre los controles reales en el AVD aislado y restaura su configuración."""
import json
import os
from pathlib import Path
import re
import statistics
import subprocess
import time
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[1]
evidence = Path(os.environ.get('GARAGE_EVIDENCE_DIR', root / 'evidence')).resolve()
screens = evidence / 'android'
app = 'com.garagetitan.ionic.evolution'
sdk = Path(os.getenv('ANDROID_HOME', str(Path.home() / 'Library/Android/sdk')))
serial = os.environ['ANDROID_SERIAL']
adb = [str(sdk / 'platform-tools/adb'), '-s', serial]
activity = app + '/com.garagetitan.ionic.MainActivity'
talkback = 'com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService'
tree_path = '/data/local/tmp/garagetitan_evolution_accessibility.xml'

def run(*args, timeout=20):
    return subprocess.check_output(adb + list(args), timeout=timeout).decode('utf-8', errors='replace').strip()

assert run('emu', 'avd', 'name').splitlines()[0] == 'GarageTitan_Ionic_Evolucion_QA_API37'
timings = []
for _ in range(5):
    run('shell', 'am', 'force-stop', app)
    time.sleep(.45)
    output = run('shell', 'am', 'start', '-W', '-n', activity)
    assert 'Status: ok' in output and 'LaunchState: COLD' in output, output
    timings.append(int(re.search(r'TotalTime:\s*(\d+)', output).group(1)))
(evidence / 'android-arranque.json').write_text(json.dumps({
    'aplicacion': app, 'android': 37, 'inicio': 'arranque en frío am start -W',
    'medicionesMs': timings, 'medianaMs': statistics.median(timings),
}, ensure_ascii=False, indent=2) + '\n')

previous = {key: run('shell','settings','get','secure',key) for key in ('enabled_accessibility_services','accessibility_enabled')}
try:
    services = [] if previous['enabled_accessibility_services'] == 'null' else previous['enabled_accessibility_services'].split(':')
    if talkback not in services:
        services.append(talkback)
    run('shell','settings','put','secure','enabled_accessibility_services',':'.join(services))
    run('shell','settings','put','secure','accessibility_enabled','1')
    time.sleep(2)
    run('shell','am','start','-W','-n',activity)
    time.sleep(.7)
    dump = run('shell','dumpsys','accessibility')
    line = next(line.strip() for line in dump.splitlines() if 'Bound services:' in line and 'TalkBack' in line)
    assert 'FEEDBACK_SPOKEN' in line
    focus = next(line.strip() for line in run('shell','dumpsys','window').splitlines() if 'mCurrentFocus' in line)
    assert app in focus, focus
    print(line)
    print(focus)
    time.sleep(1)
    run('shell', 'uiautomator', 'dump', tree_path)
    tree = ElementTree.fromstring(run('shell', 'cat', tree_path))
    values = set(value for node in tree.iter('node') for attr in ('text','content-desc') if (value := node.get(attr)))
    assert {'Inicio', 'Abrir navegación', 'Tema oscuro'}.issubset(values), sorted(values)
    print('Árbol nativo de accesibilidad confirma Inicio, Abrir navegación y Tema oscuro.')
    discovery = os.getenv('GARAGE_EMULATOR_DISCOVERY')
    capture = root.parent / 'GarageTitan' / 'scripts' / 'capture-emulator-audio.mjs'
    if discovery and capture.is_file():
        recording = subprocess.Popen(['node',str(capture),discovery,str(screens / 'talkback-muestra.wav'),'9'],
                                     stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    else:
        recording = None
    try:
        for _ in range(5):
            run('shell','input','swipe','240','460','700','460','150')
            time.sleep(.75)
        (screens / '18-talkback-foco.png').write_bytes(subprocess.check_output(adb+['exec-out','screencap','-p'],timeout=12))
        if recording:
            stdout, stderr = recording.communicate(timeout=15)
            if recording.returncode == 0:
                proof = json.loads(stdout)
                print('Audio PCM de salida virtual durante los gestos:', proof['pcmBytes'], 'bytes; muestras con señal:', proof['nonSilentSamples'])
            else:
                print('Captura de audio sin resultado:', stderr.strip())
    finally:
        if recording and recording.poll() is None:
            recording.terminate()
            recording.communicate(timeout=5)
finally:
    for key,value in previous.items():
        if value == 'null':
            run('shell','settings','delete','secure',key)
        else:
            run('shell','settings','put','secure',key,value)
    run('shell','rm','-f',tree_path)
assert previous == {key: run('shell','settings','get','secure',key) for key in previous}
print('TalkBack ejecutado con la aplicación abierta y ajustes de accesibilidad restaurados. La inteligibilidad del audio no se calificó.')
