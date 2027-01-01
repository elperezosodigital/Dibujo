// node pruebas/prueba.js [gatos|mision]   (necesita Playwright). Recorre las mismas funciones en cada tema.
// FOTOS=carpeta guarda capturas.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
const TEMAS = require('../docs/temas.js'), url = 'file://' + path.join(__dirname, '../docs/index.html'), fotos = process.env.FOTOS;
(async () => {
  const [a, ...resto] = Object.values(TEMAS);
  for (const b of resto) { assert.deepEqual(Object.keys(a), Object.keys(b)); for (const k of ['colores', 'stickers', 'laminas', 'ideas']) assert.equal(a[k].length, b[k].length, k); }
  const nav = await chromium.launch(), cx = await nav.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true, hasTouch: true }), p = await cx.newPage(), errores = [];
  p.on('pageerror', e => errores.push(e.message)); await p.route('https://**', r => r.abort());
  const foto = async n => { if (fotos) await p.screenshot({ path: `${fotos}/${n}.png` }); };
  await p.goto(url); await foto('inicio');
  const leer = (x, y) => p.evaluate(([x, y]) => [...document.getElementById('pintura').getContext('2d').getImageData(x, y, 1, 1).data], [x, y]);
  const tinta = () => p.evaluate(() => { const d = document.getElementById('pintura').getContext('2d').getImageData(0, 0, 1920, 1440).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i]; return n / 255 | 0; });
  const util = id => p.click(`#herramientas [data-id=${id}]`), acc = id => p.click(`#acciones [data-id=${id}]`), tam = v => p.$eval('#tam', (e, v) => { e.value = v; e.oninput(); }, v);
  const cerca = (x, y, m) => assert(Math.abs(x - y) <= Math.max(x, y) * .02, `${m}: ${x} / ${y}`);
  const recargar = async () => { await p.waitForFunction(() => +document.body.dataset.guardado, null, { timeout: 20000 }); await p.waitForTimeout(2500); await p.reload(); await p.waitForFunction(() => document.body.dataset.abierta, null, { timeout: 30000 }); };
  const vistas = {};
  const solo = process.argv[2], lista = Object.keys(TEMAS).filter(t => !solo || t === solo);
  for (const t of lista) {
    await p.goto(url + '#' + t); await p.waitForTimeout(400);
    vistas[t] = await p.$$eval('#herramientas button,#acciones button,#grados button', l => l.map(b => b.textContent));
    const caja = await p.locator('#vista').boundingBox(), xy = (x, y) => [caja.x + caja.width * x / 1920, caja.y + caja.height * y / 1440];
    const arrastre = async (x, y, x2, y2, n = 10) => { await p.mouse.move(...xy(x, y)); await p.mouse.down(); await p.mouse.move(...xy(x2, y2), { steps: n }); await p.mouse.up(); };
    assert.equal(await p.locator('#grados button').count(), 20); assert.equal(await tinta(), 0);
    // grafito: cada grado más blando oscurece más
    await tam(16); let oscuro = 0;
    for (const g of [0, 5, 10, 15, 19]) { await p.click(`#grados button >> nth=${g}`); const antes = await tinta(); await arrastre(100, 80 + g * 14, 800, 80 + g * 14); const n = await tinta() - antes; assert(n > oscuro, `grado ${g}`); oscuro = n; }
    let y = 420, antes = await tinta();
    for (const id of ['color', 'carbon', 'tinta', 'pincel', 'marcador', 'aerosol', 'arcoiris', 'linea', 'rectangulo', 'circulo']) { await util(id); await p.click('#primarios button >> nth=' + (y / 10 % 3 | 0)); await arrastre(100, y, 800, y + 50); const n = await tinta(); assert(n > antes, `${t}: ${id}`); antes = n; y += 95; }
    await util('borrador'); await arrastre(100, 420, 800, 470); const n = await tinta(); assert(n < antes, 'borrador');
    await acc('deshacer'); cerca(await tinta(), antes, 'deshacer'); await acc('rehacer'); cerca(await tinta(), n, 'rehacer');
    await util('espejo'); await util('linea'); await arrastre(100, 1400, 300, 1400); assert((await leer(1720, 1400))[3] > 0, 'espejo'); await util('espejo');
    // difuminar mezcla dos colores donde se juntan
    await tam(100); await util('tinta'); for (const [c, x] of [[0, 1200], [2, 1500]]) { await p.click(`#primarios button >> nth=${c}`); for (let k = 0; k < 5; k++) await arrastre(x, 250 + k * 50, x + 200, 250 + k * 50, 3); }
    await p.click('#primarios button >> nth=0'); await arrastre(1400, 250, 1400, 450, 3); await p.click('#primarios button >> nth=2'); await arrastre(1510, 250, 1510, 450, 3);
    const rojo = await leer(1420, 350); await tam(40); await util('difumino'); for (const v of [330, 360]) { await arrastre(1380, v, 1540, v, 14); await arrastre(1540, v, 1380, v, 14); }
    const mezcla = await leer(1458, 350); assert(mezcla[0] > 30 && mezcla[0] < 215 && mezcla[2] > 60 && mezcla[3] > 250, `mezcla ${mezcla} desde ${rojo}`);
    await util('sticker'); await p.click('#lista .carta >> nth=1'); await p.mouse.click(...xy(1400, 750));
    // gotero: copia el color del dibujo
    await util('gotas'); await p.mouse.click(...xy(1250, 260)); assert.equal(await p.$eval('#abrir-rueda', e => e.style.getPropertyValue('--actual')), '#e5162b');
    await p.click('#abrir-rueda'); await foto(t + '-rueda'); const r = await p.locator('#rueda').boundingBox(); await p.mouse.click(r.x + r.width * .75, r.y + r.height / 2 + 1); await p.click('#usar');
    const c = await p.$eval('#abrir-rueda', e => e.style.getPropertyValue('--actual')); assert(/^#e5[67]/.test(c), 'rueda ' + c);
    await foto(t + '-obra'); const obra = await tinta();
    // se guarda solo; otra hoja queda en blanco; la primera se copia en la nueva, más pequeña
    await acc('nueva'); assert.equal(await tinta(), 0); await acc('cuaderno'); await p.waitForSelector('#lista img'); await foto(t + '-cuaderno');
    await p.click('text=Copiar en esta hoja'); await p.waitForSelector('#escala'); await p.$eval('#escala', e => { e.value = 50; e.oninput({ target: e }); }); await p.click('text=Listo');
    cerca(await tinta() / obra * 4, 1.0, 'copia a la mitad'); await foto(t + '-copia');
    await util('tamano'); await p.$eval('#escala', e => { e.value = 200; e.oninput({ target: e }); }); await p.click('text=Listo'); cerca(await tinta(), obra, 'ida y vuelta sin pérdida'); await foto(t + '-grande');
    await acc('descargar'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#bajar-grande')]); if (fotos) await d.saveAs(`${fotos}/${t}-descarga.png`);
    for (const f of ['png', 'pdf', 'sticker']) { await acc('descargar'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#bajar-' + f)]); const r = `${require('os').tmpdir()}/garabatos-${t}.${f}`; await d.saveAs(r); const b = require('fs').readFileSync(r); assert(b.length > 9000 && b.toString('latin1', 0, 4) === (f === 'pdf' ? '%PDF' : '\x89PNG'), f); }
    const fin = await tinta(); await recargar(); cerca(await tinta(), fin, 'sigue tras recargar'); await acc('deshacer'); cerca(await tinta() / obra * 4, 1, 'deshacer tras recargar');
    // cada lámina se colorea sin que el color se salga
    for (let i = 0; i < 3; i++) { await acc('colorear'); await p.click(`#lista .carta >> nth=${i}`); await util('balde'); await p.click('#primarios button >> nth=1'); await p.mouse.click(...xy(960, 620)); const n = await tinta(); assert(n > 200 && n < 1920 * 1440 * .6, `${t} lámina ${i}: ${n}`); }
    // calcar: foto hecha aquí mismo, guía y conversión a líneas
    await acc('nueva'); const buffer = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 900; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#8ec5ee'); g.addColorStop(1, '#e8f3d8'); x.fillStyle = g; x.fillRect(0, 0, 1200, 900); x.fillStyle = '#b5532f'; x.fillRect(350, 400, 500, 400); x.fillStyle = '#5a2e22'; x.beginPath(); x.moveTo(300, 400); x.lineTo(600, 160); x.lineTo(900, 400); x.fill(); x.fillStyle = '#f5e08a'; x.fillRect(430, 480, 110, 110); x.fillRect(660, 480, 110, 110); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
    await acc('foto'); await Promise.all([p.waitForEvent('filechooser'), p.click('#calcar')]); await p.setInputFiles('#archivo', { name: 'casa.png', mimeType: 'image/png', buffer }); await p.waitForSelector('#opacidad'); assert.equal(await tinta(), 0, 'la foto no entra al dibujo'); await foto(t + '-calcar');
    await p.click('#barra >> text=Calcar automáticamente'); const lineas = await tinta(); assert(lineas > 5000 && lineas < 400000, 'líneas ' + lineas); await foto(t + '-lineas'); 
    await arrastre(200, 200, 400, 200); const conTrazo = await tinta(); await p.fill('#cuantas', '90'); await p.waitForTimeout(900); const mas = await tinta(); await p.fill('#cuantas', '50'); await p.waitForTimeout(900); cerca(await tinta(), conTrazo, 'volver al detalle de antes conserva lo dibujado'); assert(mas !== conTrazo, 'el control cambia las líneas'); await p.click('#barra >> text=Listo');
    // capas: cada una se dibuja, oculta, ordena y borra sin tocar las demás
    await acc('nueva'); await util('tinta'); await tam(60); await p.click('#primarios button >> nth=0'); await arrastre(300, 700, 1600, 700); const baseRoja = await tinta();
    await acc('capas'); await p.click('#capa-nueva'); await p.click('#cerrar'); assert.equal(await tinta(), 0, 'capa nueva vacía'); await p.click('#primarios button >> nth=2'); await arrastre(960, 300, 960, 1100);
    const visto = async () => { const b = await p.locator('#vista').screenshot(); return p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [...x.getImageData(i.width / 2, i.height * 700 / 1440, 1, 1).data]; }, 'data:image/png;base64,' + b.toString('base64')); };
    let v = await visto(); assert(v[2] > 180 && v[0] < 60, 'azul encima ' + v); await util('borrador'); await arrastre(960, 300, 960, 500); await acc('deshacer');
    await acc('capas'); await foto(t + '-capas'); await p.click('.capa.activa >> text=Bajar'); await p.click('#cerrar'); v = await visto(); assert(v[0] > 180 && v[2] < 80, 'rojo encima ' + v);
    await acc('capas'); await p.click('.capa:not(.activa) >> text=Ocultar'); await p.click('#cerrar'); v = await visto(); assert(v[2] > 180 && v[0] < 60, 'rojo oculto ' + v);
    await recargar(); v = await visto(); assert(v[2] > 180 && v[0] < 60, 'capas tras recargar ' + v);
    await acc('capas'); await p.click('.capa:not(.activa) >> text=Mostrar'); await p.click('.capa.activa >> text=Borrar'); await p.click('text=¿Seguro?'); await p.click('#cerrar'); cerca(await tinta(), baseRoja, 'queda la capa roja');
    // sticker propio
    await util('sticker'); await p.click('#hacer-sticker'); await p.click('.propio .carta'); await p.mouse.click(...xy(900, 300)); await p.waitForTimeout(100); assert(await tinta() > baseRoja, 'sticker propio'); await foto(t + '-propio');
    // digitalizar un dibujo de papel con sombra y colores
    const papel = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1200; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 1600, 1200); g.addColorStop(0, '#f4efe2'); g.addColorStop(1, '#a9a294'); x.fillStyle = g; x.fillRect(0, 0, 1600, 1200); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#e0403a'; x.beginPath(); x.arc(500, 600, 200, 0, 7); x.fill(); x.fillStyle = '#3f7fd0'; x.fillRect(950, 450, 350, 300); x.strokeStyle = '#333'; x.lineWidth = 10; x.beginPath(); x.arc(500, 600, 200, 0, 7); x.rect(950, 450, 350, 300); x.moveTo(300, 1000); x.lineTo(1300, 950); x.stroke(); return c.toDataURL('image/jpeg', .85).split(',')[1]; }), 'base64');
    await acc('foto'); await Promise.all([p.waitForEvent('filechooser'), p.click('#digitalizar')]); await p.setInputFiles('#archivo', { name: 'papel.jpg', mimeType: 'image/jpeg', buffer: papel }); await p.waitForFunction(() => document.getElementById('aviso').textContent.startsWith('Listo')); await foto(t + '-digital');
    const R = await leer(600, 720), B = await leer(1350, 720), P = await leer(1800, 1380); assert(R[0] > 150 && R[1] < 110 && R[3] > 250, 'rojo ' + R); assert(B[2] > 140 && B[0] < 120 && B[3] > 250, 'azul ' + B); assert.equal(P[3], 0, 'papel transparente ' + P);
    await util('borrador'); await arrastre(600, 720, 700, 720); assert((await leer(650, 720))[3] < 20, 'se puede borrar lo digitalizado');
    console.log('ok', t);
  }
  if (!solo) assert.deepEqual(...Object.values(vistas));
  assert.equal(await p.evaluate('(() => {' + require('fs').readFileSync(__dirname + '/borde.js', 'utf8') + '})()'), '{}', 'manchas del difumino en los bordes');
  const opaco = await p.evaluate(() => { // mezclar muchas veces no debe desteñir
    const l = Motor.lienzo(1920, 1440), c = l.pintura; c.fillStyle = '#e5162b'; c.fillRect(400, 200, 560, 600); c.fillStyle = '#0a4fd6'; c.fillRect(960, 200, 560, 600);
    for (let i = 0; i < 20; i++) Motor.ejecutar(l, { t: 'difumino', c: '', g: 40, esp: false, sem: 1, gr: 9, pts: [880, 500, .5, 0, 960, 500, .5, 0, 1040, 500, .5, 0] });
    const d = c.getImageData(860, 470, 200, 60).data; let s = 0; for (let k = 3; k < d.length; k += 4) s += d[k]; return s / 12000;
  }); assert(opaco > 252, 'el difumino destiñe: ' + opaco);
  // lápiz con presión, palma y pellizco
  const q = await p.evaluate(async () => {
    const v = document.getElementById('vista'), r = v.getBoundingClientRect(), ev = (n, id, tipo, x, y, pressure = .5) => v.dispatchEvent(new PointerEvent(n, { pointerId: id, pointerType: tipo, clientX: r.left + x, clientY: r.top + y, pressure, bubbles: true, cancelable: true }));
    const suma = () => { const d = document.getElementById('pintura').getContext('2d').getImageData(0, 0, 1920, 1440).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i]; return n; };
    document.querySelector('[data-id=nueva]').click(); document.querySelector('[data-id=grafito]').click(); const o = {};
    const raya = (y, p) => { ev('pointerdown', 50, 'pen', 50, y, p); for (let x = 60; x < 300; x += 10) ev('pointermove', 50, 'pen', x, y, p); ev('pointerup', 50, 'pen', 300, y, 0); };
    raya(50, .15); o.suave = suma(); raya(100, .9); o.fuerte = suma() - o.suave; const s = suma();
    { const k = 1920 / r.width, antes = suma(); ev('pointerdown', 50, 'pen', 50, 150, .9); ev('pointerup', 50, 'pen', 300, 150, 0); o.fin = suma() > antes && document.getElementById('pintura').getContext('2d').getImageData(200 * k, 150 * k - 20, 90 * k, 40).data.some((x, i) => i % 4 === 3 && x > 60); document.querySelector('[data-id=deshacer]').click(); }
    ev('pointerdown', 7, 'touch', 100, 200); ev('pointermove', 7, 'touch', 200, 220); ev('pointerup', 7, 'touch', 200, 220); o.palma = suma() - s;
    ev('pointerdown', 7, 'touch', 100, 200); ev('pointerdown', 8, 'touch', 200, 200); ev('pointermove', 8, 'touch', 200, 200); ev('pointermove', 8, 'touch', 300, 200); o.zoom = v.style.transform; ev('pointerup', 7, 'touch', 0, 0); ev('pointerup', 8, 'touch', 0, 0); return o;
  });
  assert(q.fuerte > q.suave * 2, 'presión'); assert.equal(q.palma, 0); assert(q.fin, 'un trazo rápido llega hasta donde se levantó el lápiz'); assert(q.zoom.includes('scale(2)'), 'pellizco ' + q.zoom);
  for (const [n, width, height] of [['vertical', 820, 1180], ['samsung', 1280, 752], ['cel', 390, 844]]) for (const h of ['', ...lista]) {
    await p.setViewportSize({ width, height }); await p.goto('about:blank'); await p.goto(url + (h && '#' + h)); await p.waitForTimeout(400);
    await foto(`${n}-${h || 'inicio'}`);
    const m = await p.evaluate(() => ({ ancho: document.documentElement.scrollWidth, hoja: document.getElementById('papel').clientWidth }));
    assert(m.ancho <= width && (!h || m.hoja > width * .5), `${n} ${h} ${JSON.stringify(m)}`);
  }
  assert.deepEqual(errores, []); await nav.close(); console.log('todo bien');
})().catch(e => { console.error(e); process.exit(1); });
