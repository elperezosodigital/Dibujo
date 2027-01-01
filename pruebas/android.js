// Instala docs/garabatos.apk en un emulador de Android y la usa con toques y lápiz del sistema.
// Uso: FOTOS=carpeta node pruebas/android.js   (con un emulador ya encendido)
const { execFileSync, spawn } = require('child_process'), fs = require('fs'), assert = require('assert'), path = require('path');
const APP = 'com.elperezosodigital.garabatos', FOTOS = process.env.FOTOS || 'fotos'; fs.mkdirSync(FOTOS, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 27, timeout: 120000 }), sh = c => adb('shell', c).toString().trim();
const espera = ms => new Promise(r => setTimeout(r, ms));
const hasta = async (que, f, s = 40) => { for (const t = Date.now(); Date.now() - t < s * 1000; await espera(que === 'Android en reposo' ? 15000 : 500)) { try { const v = await f(); if (v) return v; } catch {} } throw new Error('no llegó: ' + que); };
const foto = n => fs.writeFileSync(path.join(FOTOS, n + '.png'), adb('exec-out', 'screencap', '-p'));
let js, desp, dpr, terminada = false;
process.on('exit', c => { if (!terminada && !c) { console.error('la prueba se cortó sin terminar'); process.exitCode = 1; } });
const caidas = () => sh('logcat -b crash -d').split('\n').filter(l => l.includes(APP)); // la app se cerró sola
async function abrir() { // si la página se reinicia mientras se conecta el depurador, se conecta de nuevo
  for (let i = 0; ; i++) try { return await conectar(); } catch (e) { console.log('conexión', i + 1, e.message); assert.deepEqual(caidas(), []); if (i === 2) throw e; await espera(2000); }
}
async function conectar() {
  sh(`am start -W -n ${APP}/.MainActivity`);
  const pid = await hasta('proceso', () => sh(`pidof ${APP}`)); await hasta('página', () => sh('cat /proc/net/unix').includes('webview_devtools_remote_' + pid));
  adb('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + pid);
  const url = await hasta('depurador', async () => (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page')?.webSocketDebuggerUrl);
  const ws = new WebSocket(url), esperas = new Map(); let n = 0; await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
  ws.onclose = () => { for (const f of esperas.values()) f({ cerrada: true }); esperas.clear(); };
  ws.onmessage = e => { const m = JSON.parse(e.data); esperas.get(m.id)?.(m); esperas.delete(m.id); };
  js = f => new Promise((ok, mal) => { const id = ++n; if (ws.readyState !== 1) return mal(new Error('se cerró la conexión con la página')); esperas.set(id, m => m.cerrada ? mal(new Error('se cerró la conexión con la página')) : m.result?.exceptionDetails ? mal(new Error(m.result.exceptionDetails.exception?.description)) : ok(m.result?.result?.value)); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: f, awaitPromise: true, returnByValue: true } })); });
  await hasta('app lista', () => js('document.readyState === "complete" && !!document.querySelector("#acciones button")'));
  await js('window.fallos = []; addEventListener("error", e => fallos.push(e.message)); addEventListener("unhandledrejection", e => fallos.push(String(e.reason))); addEventListener("pointerdown", e => window.ultimo = [e.clientX, e.clientY, e.pointerType], true); window.sueltos = 0; window.eventos = []; for (const t of ["pointerup", "pointercancel"]) addEventListener(t, e => { sueltos++; eventos.push([t, e.pointerType, e.target.id || e.target.textContent.slice(0, 12), Math.round(e.clientX), Math.round(e.clientY), "tam=" + document.getElementById("tam")?.value].join(" ")); }, true); 1');
  await espera(1500);
}
async function calibrar() { // dónde empieza la página dentro de la pantalla
  dpr = await js('devicePixelRatio'); const [w, h] = sh('wm size').match(/(\d+)x(\d+)/).slice(1).map(Number), x = Math.max(w, h) - 4, y = Math.min(w, h) >> 1;
  await js('window.ultimo = null; 1'); sh(`input tap ${x} ${y}`); const u = await hasta('toque', () => js('window.ultimo')); desp = [x - u[0] * dpr, y - u[1] * dpr];
}
const entrar = async orden => { const n = await js('sueltos'); sh(orden); await hasta('que la app reciba: ' + orden, () => js(`sueltos > ${n}`), 30); await js('new Promise(r => setTimeout(() => requestAnimationFrame(() => r(1)), 60))'); }; // un emulador ahogado entrega los toques tarde
const pant = (x, y) => [Math.round(x * dpr + desp[0]), Math.round(y * dpr + desp[1])];
async function tocar(sel) {
  const c = await hasta(sel, () => js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; })()`));
  await entrar(`input tap ${pant(...c).join(' ')}`); await espera(500);
}
async function raya(x1, y1, x2, y2, con = 'stylus', ms = 350) {
  const r = await js('(() => { const r = document.getElementById("vista").getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()'), p = (x, y) => pant(r[0] + r[2] * x / 1920, r[1] + r[3] * y / 1440).join(' ');
  await entrar(`input ${con} swipe ${p(x1, y1)} ${p(x2, y2)} ${ms}`); await espera(400);
}
const tinta = () => js('(() => { const q = document.getElementById("pintura").getContext("2d").getImageData(0, 0, 1920, 1440).data; let n = 0; for (let i = 3; i < q.length; i += 4) n += q[i]; return n / 255 | 0; })()');
const util = i => tocar(`#herramientas [data-id=${i}]`), acc = i => tocar(`#acciones [data-id=${i}]`), tam = v => js(`(() => { const e = document.getElementById('tam'); e.value = ${v}; e.oninput(); })()`);
const ok = t => console.log('ok', t);
const recibido = () => js('eventos.slice(-30).join("\\n")'); // lo que la app recibió, para explicar un fallo
const nodo = re => { sh('rm -f /sdcard/v.xml; uiautomator dump /sdcard/v.xml || true'); /* a veces se cae después de escribir el archivo */ const m = [...sh('cat /sdcard/v.xml').matchAll(/<node [^>]*>/g)].map(x => x[0]).find(x => re.test(x)); if (!m) return null; const b = m.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).slice(1).map(Number); return [(b[0] + b[2]) / 2 | 0, (b[1] + b[3]) / 2 | 0]; };

(async () => {
  const registro = spawn('adb', ['logcat', '-v', 'time', '-T', '1']); registro.stdout.pipe(fs.createWriteStream(path.join(FOTOS, 'registro.txt'))); process.on('exit', () => registro.kill());
  if (process.env.REPOSO) await hasta('Android en reposo', () => { const c = Number(sh('cat /proc/loadavg').split(' ')[0]), t = Number(sh('cat /proc/uptime').split(' ')[0]); console.log('carga', c, 'encendida hace', t | 0); return t > 120 && c < 4; }, 300);
  sh('logcat -b crash -c'); sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put system accelerometer_rotation 0; settings put system user_rotation 0; svc power stayon true; settings put secure stylus_handwriting_enabled 0');
  adb('install', '-r', path.join(__dirname, '../docs/garabatos.apk')); ok('instalada, WebView ' + (sh('dumpsys webviewupdate').match(/Current WebView package[^\n]*/) || [''])[0]);
  await abrir(); foto('1-inicio'); await calibrar(); await tocar('.puerta[data-tema=gatos] button'); await hasta('tema', () => js('!!document.getElementById("vista").getBoundingClientRect().width')); await espera(1500); foto('2-gatos'); ok('tema de gatos');
  if (process.env.DIFUMINO) { // diagnóstico: repite solo la mezcla y cuenta qué llegó y qué se pintó
    await js('window.rastro = []; for (const t of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) document.getElementById("vista").addEventListener(t, e => rastro.push(t[7] + Math.round(e.clientX) + (t === "pointermove" ? "/" + (e.getCoalescedEvents?.().length) : "") + "p" + e.pressure.toFixed(1)), true); for (const c of document.querySelectorAll("canvas")) c.addEventListener("contextlost", () => rastro.push("PERDIDO " + c.id)); 1');
    for (let v = 1; v <= 14; v++) {
      if (v > 1) await acc('nueva'); await js('rastro.length = 0; 1');
      await util('tinta'); await tam(90); await tocar('#primarios button:nth-child(1)'); await raya(300, 600, 880, 600); await tocar('#primarios button:nth-child(3)'); await raya(1040, 600, 1620, 600);
      await util('difumino'); await tam(60); for (let i = 0; i < 4; i++) { await raya(800, 600, 1150, 600, 'stylus', 700); await raya(1150, 600, 800, 600, 'stylus', 700); }
      console.log('vez', v, await js('(() => { const q = document.getElementById("pintura").getContext("2d").getImageData(0, 600, 1920, 1).data; let n = 0; for (let x = 700; x < 1200; x++) if (q[x * 4] > 40 && q[x * 4 + 2] > 60 && q[x * 4 + 3] > 60) n++; return n + " | " + [320, 600, 850, 900, 940, 980, 1020, 1060, 1300, 1600].map(x => x + ":" + [...q.slice(x * 4, x * 4 + 4)].join(",")).join("  "); })()'));
      console.log('   ', await js('rastro.join(" ")'));
    }
    terminada = true; process.exit(0);
  }
  await util('grafito'); await tam(30); await raya(200, 200, 900, 260); assert.equal((await js('window.ultimo'))[2], 'pen', 'el lápiz del sistema llega como lápiz'); assert(await tinta() > 500); ok('grafito con lápiz');
  await util('tinta'); await tam(90); await tocar('#primarios button:nth-child(1)'); await raya(300, 600, 880, 600); await tocar('#primarios button:nth-child(3)'); await raya(1040, 600, 1620, 600);
  await util('difumino'); await tam(60); for (let i = 0; i < 4; i++) { await raya(800, 600, 1150, 600, 'stylus', 700); await raya(1150, 600, 800, 600, 'stylus', 700); }
  const mezcla = await js('(() => { const q = document.getElementById("pintura").getContext("2d").getImageData(700, 600, 500, 1).data; let n = 0; for (let i = 0; i < q.length; i += 4) if (q[i] > 40 && q[i + 2] > 60 && q[i + 3] > 60) n++; return n; })()'); foto('3-difumino'); assert(mezcla > 20, 'puntos mezclados: ' + mezcla); ok('difumino, puntos con los dos colores: ' + mezcla);
  await util('sticker'); await tocar('#lista .carta'); await raya(960, 1050, 961, 1050, 'stylus', 80); foto('3-dibujo');
  let a = await tinta(); await raya(300, 900, 500, 900, 'touchscreen'); assert.equal(await tinta(), a, 'la mano no raya cuando se usa lápiz'); ok('la palma no raya');
  await acc('deshacer'); assert(await tinta() < a); await acc('rehacer'); ok('deshacer y rehacer');
  await acc('capas'); await tocar('#capa-nueva'); await tocar('#cerrar'); assert.equal(await tinta(), 0); await util('marcador'); await tam(90); await tocar('#primarios button:nth-child(2)'); await raya(200, 1250, 1700, 1250); foto('4-capas'); ok('capa nueva'); a = await tinta();
  const fallos = await js('fallos'); await espera(2500);
  sh(`am force-stop ${APP}`); await hasta('cierre', () => !sh(`pidof ${APP} || true`)); await abrir(); await calibrar(); await js('document.getElementById("vista").getBoundingClientRect().width') || await tocar('.puerta[data-tema=gatos] button'); await espera(3000);
  const b = await tinta(); assert(Math.abs(b - a) < a * .01 + 5, `al reabrir: ${a} y ${b}`); foto('5-reabierta'); ok('el dibujo sigue al cerrar y abrir');
  for (const f of ['png', 'pdf']) { await acc('descargar'); await tocar('#bajar-' + f); await hasta('hoja de compartir', () => /Chooser|Resolver/i.test(sh('dumpsys activity activities | grep -E "ResumedActivity|topResumed"'))); await espera(1500); foto('6-compartir-' + f); sh('input keyevent 4'); await espera(1500); ok('compartir ' + f); }
  adb('push', path.join(__dirname, 'foto.jpg'), '/sdcard/Pictures/foto.jpg'); sh('am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/foto.jpg'); await espera(2500);
  await acc('foto'); await tocar('#auto'); await espera(4000); foto('7-escoger-foto');
  const calcada = () => js('!!document.getElementById("cuantas")'), enfrente = () => sh('dumpsys activity activities | grep -E "topResumedActivity" || true').match(/[\w.]+\/[\w.$]+/)?.[0];
  for (let i = 1; !await calcada(); i++) { // el selector es de Android y a veces pierde el primer toque; solo se repite mientras siga enfrente
    const donde = enfrente(); console.log('selector, intento', i, donde); if (donde?.startsWith(APP)) { await hasta('calcado, ya de vuelta en la app', calcada, 30); break; } if (i > 4) throw new Error('el selector no devolvió la foto');
    const t = await hasta('foto en el selector', () => nodo(/content-desc="(Photo|Foto)[^"]*(taken|,|20\d\d)/i) || nodo(/text="foto\.jpg"/) || nodo(/resource-id="[^"]*(icon_thumbnail|thumbnail|icon_thumb)"/), 30); sh(`input tap ${t.join(' ')}`); await espera(3000);
    if (!enfrente()?.startsWith(APP)) { const mas = nodo(/text="(Add|Done|Agregar|Select|Open)[^"]*"/i); if (mas) sh(`input tap ${mas.join(' ')}`); await espera(3000); }
  }
  assert(await tinta() > 1000); await espera(800); foto('8-calcado'); ok('calcado automático desde la galería');
  const todos = [...fallos, ...await js('fallos')]; assert.deepEqual(todos, [], 'errores de la página'); assert.deepEqual(caidas(), [], 'la app se cerró sola'); terminada = true; console.log('todo bien'); process.exit(0);
})().catch(async e => { try { foto('fallo'); } catch {} console.error(e); try { console.error('recibido', await Promise.race([recibido(), espera(5000)])); } catch (x) { console.error('recibido: sin respuesta', x.message); } try { console.error(sh('logcat -b crash -d -t 40')); } catch {} try { console.error(fs.readFileSync(path.join(FOTOS, 'registro.txt'), 'utf8').split('\n').filter(l => /garabatos|lowmemorykiller: Kill|lmkd.*kill|ANR in|has died|Fatal signal|SIG(SEGV|ILL|ABRT|TRAP)|OutOfMemory|render.?process|Renderer|chromium|Capacitor|WebViewUpdate|Killing/i.test(l) && !/NativeTombstone|TimedProcessReaper|OomAdjuster|OpenGLRenderer|SystemServerTiming|AiAiEcho/.test(l)).slice(-45).join('\n')); console.error(sh('free -m; uptime')); } catch {} process.exit(1); });
