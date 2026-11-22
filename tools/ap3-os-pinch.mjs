import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';

const root = resolve(import.meta.dirname,'..');
const adbPath = join(process.env.ANDROID_HOME || join(homedir(), 'Library/Android/sdk'), 'platform-tools/adb');
const serial = process.env.ANDROID_SERIAL || 'emulator-5554';
const adb = (...args) => execFileSync(adbPath, ['-s',serial,...args], {timeout:20000,maxBuffer:20*1024*1024});
const shell = (...args) => adb('shell',...args).toString().trim();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = resolve(process.env.GARAGETITAN_AP3_EVIDENCE || join(root,'evidence/ap3'));
const app = 'com.garagetitan.ionic';
const proofFile = join(evidence,'android.json');
const proof = JSON.parse(readFileSync(proofFile,'utf8'));
const avd = adb('emu','avd','name').toString().split(/\r?\n/)[0];
if (!proof.ok || !/^Garage(?:AP3|Titan_AP3_API37)$/.test(avd) || avd !== proof.avd)
  throw new Error('Se requiere la prueba AP3 aprobada en el AVD aislado.');
const webPackage = shell('pm','path',app).split('\n')[0].slice('package:'.length);
if (hash(adb('exec-out','cat',webPackage)) !== proof.apkSha256) throw new Error('APK distinto.');

const probeJar = resolve(process.argv[2]);
adb('push',probeJar,'/data/local/tmp/ap3-pinch-input.jar');
const pid = shell('pidof', app);
const port = adb('forward','tcp:0','localabstract:webview_devtools_remote_'+pid).toString().trim();
let browser;
try {
  browser = await chromium.connectOverCDP('http://127.0.0.1:'+port, {timeout:12000});
  const page = browser.contexts().flatMap(context=>context.pages()).find(candidate=>candidate.url().startsWith('https://localhost'));
  await page.goto('https://localhost/galeria');
  await page.getByRole('button',{name:'Ampliar Inspección QA'}).click();
  const stage = page.locator('dialog[open] .ap3-photo-stage');
  const scale = page.locator('dialog[open] output');
  await expect(scale).toHaveText('100 %');
  const [dpr, cssHeight] = await page.evaluate(() => [devicePixelRatio, innerHeight]);
  const pixelsHeight = Number(shell('wm','size').split('x').at(-1));
  const inset = Math.max(0, (pixelsHeight - cssHeight * dpr) / 2);
  const box = await stage.boundingBox();
  if (!box) throw new Error('Visor sin rectángulo activo.');
  const x = Math.round((box.x + box.width / 2) * dpr);
  const y = Math.round((box.y + box.height / 2) * dpr + inset);
  const small = Math.round(box.width * dpr * .12), large = Math.round(box.width * dpr * .32);
  await page.evaluate(() => {
    window.ap3PointerEvidence = [];
    for (const type of ['pointerdown','pointerup']) {
      document.addEventListener(type, e => {
        const inside = e.target instanceof Element && Boolean(e.target.closest('.ap3-photo-stage'));
        if (inside) window.ap3PointerEvidence.push({type, id:e.pointerId, trusted:e.isTrusted, source:e.pointerType});
      }, true);
    }
  });
  const inject = (from,to) => shell('CLASSPATH=/data/local/tmp/ap3-pinch-input.jar','app_process','/system/bin','PinchInput',
                                  String(x),String(y),String(from),String(to));
  inject(small,large);
  await expect(scale).toHaveText(/^(2\d\d|3\d\d) %$/);
  const enlarged = await scale.textContent();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const bytes = adb('exec-out','screencap','-p');
  const file = '11-pinch-desde-android.png';
  inject(large,small);
  await expect(scale).toHaveText('100 %');
  const events = await page.evaluate(() => window.ap3PointerEvidence);
  expect(new Set(events.filter(e=>e.type==='pointerdown').map(e=>e.id)).size).toBeGreaterThanOrEqual(2);
  expect(events.every(e=>e.trusted && e.source==='touch')).toBe(true);
  writeFileSync(join(evidence,'capturas',file),bytes);
  proof.captures = proof.captures.filter(entry=>entry.file!==file);
  proof.captures.push({file,resolution:[bytes.readUInt32BE(16),bytes.readUInt32BE(20)],sha256:hash(bytes)});
  proof.checks.pinchAndroidDispatcher = true;
  proof.pinchAndroid = { before:'100 %', enlarged, reduced:await scale.textContent(), events };
  writeFileSync(proofFile, JSON.stringify(proof,null,2)+'\n');
  console.log(JSON.stringify(proof.pinchAndroid,null,2));
} finally {
  if (browser) await browser.close();
  adb('forward','--remove','tcp:'+port);
}
