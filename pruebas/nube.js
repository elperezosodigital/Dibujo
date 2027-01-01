// Copia en Google Drive contra un Drive de mentira: node pruebas/nube.js (necesita Playwright)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const RAIZ = path.join(__dirname, '../docs'), TIPO = { js: 'text/javascript', css: 'text/css', html: 'text/html', png: 'image/png', json: 'application/json', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; try { let b = fs.readFileSync(path.join(RAIZ, u)); if (u === '/nube.js') b = b.toString().replace('android: false', 'android: true'); r.writeHead(200, { 'content-type': TIPO[u.split('.').pop()] }); r.end(b); } catch { r.writeHead(404); r.end(); } });
const drive = new Map(); let n = 0, vence = false, caido = false, cuenta = { altas: 0, cambios: 0 };
async function falso(ruta) { // lo justo de la API v3: buscar, crear, cambiar y bajar
  const q = ruta.request(), u = new URL(q.url()), m = q.method(), cab = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const dar = (o, status = 200) => ruta.fulfill({ status, headers: { ...cab, 'content-type': 'application/json' }, body: typeof o === 'string' ? o : JSON.stringify(o) });
  if (m === 'OPTIONS') return ruta.fulfill({ status: 204, headers: cab }); if (caido) return ruta.abort();
  assert.match(q.headers().authorization, /^Bearer t\d/); if (vence) { vence = false; return dar({}, 401); }
  const id = u.pathname.split('/files/')[1];
  if (m === 'GET' && id) return dar(drive.get(id).cuerpo.toString());
  if (m === 'GET') { const c = [...u.searchParams.get('q').matchAll(/key='(\w+)' and value='([^']+)'/g)]; assert(c.length && /trashed=false/.test(u.searchParams.get('q'))); return dar({ files: [...drive.values()].filter(f => c.every(([, k, v]) => f.appProperties[k] === v)).map(({ cuerpo, ...f }) => f) }); }
  let meta, cuerpo;
  if (u.pathname.startsWith('/upload')) { const b = q.postDataBuffer(), lim = q.headers()['content-type'].split('boundary=')[1], t = b.toString('latin1'), p = t.split('--' + lim); meta = JSON.parse(Buffer.from(p[1].split('\r\n\r\n')[1], 'latin1').toString()); cuerpo = Buffer.from(p[2].slice(p[2].indexOf('\r\n\r\n') + 4, -2), 'latin1'); } else meta = JSON.parse(q.postData());
  if (m === 'PATCH') { if (!drive.has(id)) return dar({}, 404); cuenta.cambios++; Object.assign(drive.get(id), meta, { cuerpo }); return dar({ id }); }
  cuenta.altas++; const nuevo = 'f' + ++n; drive.set(nuevo, { ...meta, id: nuevo, cuerpo }); return dar({ id: nuevo });
}
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://127.0.0.1:${srv.address().port}/index.html#gatos`, b = await chromium.launch(), fallos = [];
  const tableta = async (permiso = false) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }); await c.route('https://www.googleapis.com/**', falso); await c.route('https://oauth2.googleapis.com/**', r => r.fulfill({ status: 200, body: '' }));
    await c.addInitScript(p => { window.llamadas = []; let permiso = p || !!localStorage.getItem('permiso-falso'), t = 1;
      window.Capacitor = { getPlatform: () => 'android', isNativePlatform: () => true, async nativePromise(q, m, o) { llamadas.push(m); if (q !== 'Nube') return {}; if (m === 'token') { if (!permiso && !o.interactivo) throw { code: 'PERMISO' }; if (window.niega) throw { code: 'CANCELADO' }; permiso = true; localStorage.setItem('permiso-falso', 1); return { token: 't' + t }; } if (m === 'olvidar') t++; if (m === 'salir') { permiso = false; localStorage.removeItem('permiso-falso'); } return {}; } }; }, permiso);
    const p = await c.newPage(); p.on('pageerror', x => fallos.push(x.message)); await p.goto(url); await p.waitForTimeout(1200); return p;
  };
  const acc = (p, i) => p.click(`#acciones [data-id=${i}]`), raya = async (p, y, x2 = 1500) => { const r = await p.locator('#vista').boundingBox(), f = (x, y) => [r.x + r.width * x / 1920, r.y + r.height * y / 1440]; await p.mouse.move(...f(200, y)); await p.mouse.down(); await p.mouse.move(...f(x2, y), { steps: 6 }); await p.mouse.up(); };
  const abrir = async p => { await acc(p, 'cuaderno'); await p.click('#abrir-drive'); }, estado = (p, re) => p.waitForFunction(r => new RegExp(r).test(document.getElementById('estado-drive')?.textContent), re, { timeout: 15000 });
  const guardada = async p => { const antes = p.ultima; p.ultima = await (await p.waitForFunction(a => { const g = document.body.dataset.guardado; return g && g !== a && g; }, antes)).jsonValue(); }, subir = p => p.evaluate(() => Nube.sincronizar()), tipos = t => [...drive.values()].filter(f => f.appProperties.tipo === t);
  const p = await tableta(); await p.click('#herramientas [data-id=tinta]'); await p.click('#primarios button >> nth=0'); await raya(p, 400); await guardada(p); assert.equal(drive.size, 0, 'nada sale antes de conectar');
  await p.evaluate(() => window.niega = true); await abrir(p); await p.click('#drive-conectar'); await p.waitForFunction(() => /No se conectó/.test(document.getElementById('aviso').textContent)); assert(!await p.evaluate(() => Nube.activa)); assert.equal(drive.size, 0);
  await p.evaluate(() => window.niega = false); await abrir(p); await p.click('#drive-conectar'); await estado(p, 'Todas las hojas'); assert.deepEqual(['carpeta', 'editables', 'dibujo', 'editable'].map(t => tipos(t).length), [1, 1, 1, 1]); console.log('ok conectar y subir');
  const d = tipos('dibujo')[0]; assert.equal(d.cuerpo.toString('latin1', 1, 4), 'PNG'); assert.match(d.name, /^Dibujo \d{4}-\d\d-\d\d \d\d\.\d\d\.\d\d\.png$/); assert(!/Amalia|Mateo/.test(JSON.stringify([...drive.values()].map(f => f.name)))); if (process.env.FOTOS) { fs.writeFileSync(process.env.FOTOS + '/drive.png', d.cuerpo); await p.screenshot({ path: process.env.FOTOS + '/drive-panel.png' }); }
  await p.click('#cerrar'); await raya(p, 800); await guardada(p); vence = true; await subir(p); assert.equal(tipos('dibujo').length, 1, 'la misma hoja se actualiza, no se duplica'); assert((await p.evaluate(() => llamadas)).includes('olvidar')); console.log('ok actualizar, con permiso vencido');
  await acc(p, 'nueva'); await raya(p, 600); await guardada(p); caido = true; await subir(p); await abrir(p); await estado(p, 'Falta 1 hoja.*internet'); caido = false; await p.evaluate(() => dispatchEvent(new Event('online'))); await estado(p, 'Todas las hojas'); assert.equal(tipos('dibujo').length, 2); console.log('ok sin internet y de vuelta'); await p.click('#cerrar');
  for (const f of tipos('dibujo')) drive.delete(f.id); await raya(p, 900); await guardada(p); await subir(p); assert.equal(tipos('dibujo').length, 1, 'si la borran en Drive se vuelve a crear'); console.log('ok borrada en Drive');
  await p.reload(); await p.waitForTimeout(1200); const antes = { ...cuenta }; await subir(p); assert.deepEqual(cuenta, antes, 'al reabrir no vuelve a subir lo que ya está'); console.log('ok reabrir');
  // otra tableta con la misma cuenta
  const q = await tableta(); await abrir(q); await q.click('#drive-conectar'); await estado(q, 'Todas'); await q.click('#drive-traer'); await q.waitForSelector('#lista .opcion >> nth=1'); assert.equal(await q.locator('#lista .opcion').count(), 2); await q.click('#lista .opcion >> nth=0'); await q.waitForSelector('text=Listo, está en el cuaderno'); await q.click('#cerrar'); await acc(q, 'cuaderno'); await q.click('#lista .carta >> nth=0'); await q.waitForFunction(() => document.body.dataset.abierta);
  const tinta = x => x.evaluate(() => { const q = document.getElementById('pintura').getContext('2d').getImageData(0, 0, 1920, 1440).data; let n = 0; for (let i = 3; i < q.length; i += 4) n += q[i]; return n / 255 | 0; }); const t = await tinta(q); assert(t > 1000); await acc(q, 'deshacer'); assert(await tinta(q) < t, 'sigue siendo editable'); console.log('ok traer a otra tableta y editar');
  await abrir(p); await p.click('#drive-salir'); await p.click('#drive-salir'); await p.waitForSelector('text=Conectar con Google'); const fin = drive.size; await p.click('#cerrar'); await raya(p, 1100); await guardada(p); await subir(p); assert.equal(drive.size, fin); console.log('ok desconectar');
  assert.deepEqual(fallos, []); console.log('todo bien'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
