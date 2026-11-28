// Recorre toda la presentación con la flecha derecha (pasos incluidos), guarda una captura por pulsación
// y reporta errores de consola y archivos que no cargan. node recorrer.mjs <url> <carpeta>
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const HS = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1194/chrome-linux/headless_shell';
const [URL0, OUT] = process.argv.slice(2);
const PORT = 9600 + Math.floor(Math.random() * 50);
const ch = spawn(HS, ['--no-sandbox', `--remote-debugging-port=${PORT}`, '--hide-scrollbars', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pend = new Map(); const errores = [];
async function conectar() { for (let i = 0; i < 80; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find((t) => t.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(100); } }
const cmd = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
ws = new WebSocket(await conectar()); await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result); pend.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') errores.push('EXC ' + JSON.stringify(d.params.exceptionDetails).slice(0, 300));
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errores.push('console ' + JSON.stringify(d.params.args).slice(0, 200));
  if (d.method === 'Log.entryAdded' && ['error', 'warning'].includes(d.params.entry.level)) errores.push(d.params.entry.level + ' ' + d.params.entry.text + ' ' + (d.params.entry.url || '')); });
await cmd('Runtime.enable'); await cmd('Log.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: URL0 }); await sleep(2500);
const ev = async (js) => (await cmd('Runtime.evaluate', { expression: js, returnByValue: true })).result.value;
let k = 0, prev = '';
for (let i = 0; i < 40; i++) {
  const est = await ev(`location.hash + ' ' + document.title`);
  const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); writeFileSync(`${OUT}/p${String(k++).padStart(2, '0')}.jpg`, Buffer.from(r.data, 'base64'));
  if (est === prev && / (\d+)\/\1$/.test(est)) break;
  prev = est; console.log(est);
  for (const type of ['keyDown', 'keyUp']) await cmd('Input.dispatchKeyEvent', { type, key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
  await sleep(2600);
}
const imgs = await ev(`[...document.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth === 0 && getComputedStyle(i).display !== 'none').map(i => i.getAttribute('src'))`);
console.log('imágenes rotas visibles:', JSON.stringify(imgs));
console.log('errores:', errores.length ? '\n' + errores.join('\n') : 'ninguno');
ws.close(); ch.kill();
