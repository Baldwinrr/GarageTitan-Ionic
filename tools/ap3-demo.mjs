import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

const avd = 'GarageTitan_AP3_API37';
const app = 'com.garagetitan.ionic';
const sdk = process.env.ANDROID_HOME || join(homedir(), 'Library/Android/sdk');
const root = resolve(import.meta.dirname, '..');
const [action, providedApk] = process.argv.slice(2);
const apk = providedApk || join(root,'output/AP3/GarageTitan-Ionic-1.2.0-debug.apk');
const adb = (...args) => execFileSync(join(sdk,'platform-tools/adb'), args,
  {timeout:45000,maxBuffer:20*1024*1024,stdio:['ignore','pipe','pipe']});
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function emulatorSerials() {
  return adb('devices').toString().split('\n').map(line => line.match(/^(emulator-\d+)\s+device$/)?.[1]).filter(Boolean);
}

function findAvd() {
  return emulatorSerials().find(serial => adb('-s',serial,'emu','avd','name').toString().split(/\r?\n/)[0] === avd);
}

async function boot() {
  let serial = findAvd();
  if (!serial) {
    if (adb('devices').toString().split('\n').some(line => /^emulator-\d+\s/.test(line))) {
      throw new Error('Cierra el otro emulador desde su ventana. La demostración usa GarageTitan_AP3_API37.');
    }
    spawn(join(sdk,'emulator/emulator'),
      ['@'+avd,'-no-snapshot','-no-audio','-gpu','host','-feature','-Vulkan','-memory','2048','-cores','2'],
      { detached:true,stdio:'ignore' }).unref();
  }
  for (let step = 0; step < 100; step++) {
    try {
      serial = findAvd();
      if (serial && adb('-s',serial,'shell','getprop','sys.boot_completed').toString().trim() === '1') return serial;
    } catch { /* El dispositivo todavía se está iniciando. */ }
    await wait(750);
  }
  throw new Error('El AVD de AP3 no terminó de iniciar.');
}

async function evalInWebView(serial, expression) {
  const rpc = (...args) => adb('-s',serial,...args).toString().trim();
  let port;
  let socket;
  try {
    const pid = rpc('shell','pidof',app);
    port = rpc('forward','tcp:0','localabstract:webview_devtools_remote_'+pid);
    let url;
    for (let step=0; step<20 && !url; step++) {
      try {
        const response = await fetch('http://127.0.0.1:'+port+'/json/list', {signal:AbortSignal.timeout(750)});
        url = (await response.json()).find(item=>item.url.startsWith('https://localhost'))?.webSocketDebuggerUrl;
      } catch { /* WebView aún no publicó el destino. */ }
      if (!url) await wait(400);
    }
    if (!url) throw new Error('No se pudo localizar el WebView de GarageTitan.');
    socket = new WebSocket(url.replace('localhost:', '127.0.0.1:'));
    await new Promise((done,fail) => {
      const timeout = setTimeout(() => fail(new Error('No respondió la aplicación.')),10000);
      socket.addEventListener('error', () => { clearTimeout(timeout); fail(new Error('WebView desconectado.')); }, {once:true});
      socket.addEventListener('open', () => socket.send(JSON.stringify(
        {id:1,method:'Runtime.evaluate',params:{expression,returnByValue:true}})), {once:true});
      socket.addEventListener('message', event => {
        const data = JSON.parse(event.data);
        if (data.id !== 1) return;
        clearTimeout(timeout);
        if (data.error || data.result?.exceptionDetails) fail(new Error('No se pudo preparar la vista.'));
        else done();
      });
    });
  } finally {
    socket?.close();
    if (port) rpc('forward','--remove','tcp:'+port);
  }
}

async function main() {
  if (!['restaurar','tablet','telefono','visor'].includes(action)) throw new Error('Usa restaurar, tablet, telefono o visor.');
  const serial = await boot();
  const rpc = (...args) => adb('-s',serial,...args).toString().trim();
  if (action === 'tablet') {
    rpc('shell','wm','size','1600x1200');
    rpc('shell','wm','density','240');
  } else {
    rpc('shell','wm','size','reset');
    rpc('shell','wm','density','reset');
  }
  if (action === 'restaurar') {
    const installed = rpc('shell','pm','path',app).split('\n')[0].replace(/^package:/,'');
    if (!installed.startsWith('/') || digest(adb('-s',serial,'exec-out','cat',installed)) !== digest(readFileSync(apk))) {
      if (!rpc('install','--no-streaming','-r',apk).includes('Success')) throw new Error('El APK no se pudo instalar.');
    }
    rpc('shell','am','force-stop',app);
  }
  rpc('shell','svc','power','stayon','true');
  rpc('shell','wm','dismiss-keyguard');
  rpc('shell','am','start','-W','-n',app+'/.MainActivity');
  const route = action === 'tablet' ? '/servicios' : action === 'visor' ? '/galeria' : '/garaje';
  let script = 'location.assign(' + JSON.stringify('https://localhost'+route) + ')';
  if (action === 'restaurar') {
    const copper = '9ba8a146-cfd1-4c30-a2b4-45656316d041';
    const vehicles = [
      {id:copper,name:'Cobre QA',km:42600},
      {id:'6e4a058d-6ff1-4574-bd52-e28ab73cb812',name:'Vehículo de apoyo QA',km:15800},
    ];
    const workspace = {
      services: [
        {id:'a2230528-3355-439a-846b-01e2556d8a11',vehicleId:copper,title:'Servicio temporal QA',date:'2026-11-22'},
        {id:'b6d0febb-0c98-4363-9d5b-014f600ff4c3',vehicleId:copper,title:'Cambio de aceite QA',date:'2026-11-22'},
      ],
      photos: [
        {id:'0784063d-c91a-4444-af99-7d27cb02bb67',vehicleId:copper,title:'Inspección QA',
          image:'data:image/png;base64,' + readFileSync(join(root,'tests/fixtures/inspeccion-qa.png')).toString('base64')},
      ],
    };
    const entries = {'garagetitan-ionic-vehicles-v1':JSON.stringify(vehicles),
      'garagetitan-ionic-workshop-v1':JSON.stringify(workspace),'garagetitan-ionic-theme':'light'};
    script = 'for (const [k,v] of Object.entries(' + JSON.stringify(entries) + ')) localStorage.setItem(k,v); ' + script;
  }
  await evalInWebView(serial,script);
  console.log(avd + ' · ' + (action === 'tablet' ? 'panel de tableta' : action === 'restaurar' ? 'datos de demo repuestos' : 'teléfono'));
}

main().catch(error=>{ console.error(error.message); process.exitCode = 1; });
