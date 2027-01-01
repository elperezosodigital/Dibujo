'use strict';
{
const $ = id => document.getElementById(id);
const { ANCHO: W, ALTO: H, GRADOS, TRAZOS, nuevo, rgb, hex } = Motor;
const ctx = id => { const c = $(id); c.width = W; c.height = H; return c.getContext('2d'); };
const fc = ctx('foto'), lc = ctx('lineas'), hoja = Motor.lienzo(W, H, nuevo(1, 1), ctx('trazo')), tc = hoja.trazo;
let pc = hoja.pintura; // siempre la capa activa

const ICO = {
  grafito: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', color: 'M5 21V9l4-6 4 6v12zM5 9h8M9 3v3M16 21V11l3-4 3 4v10z', carbon: 'M5 19L15 5l4 3L9 21zM3 22h6', tinta: 'M12 3l5 9-3 8h-4l-3-8zM12 3v9M12 12a1 1 0 1 0 0 .1',
  pincel: 'M20 4L10 14M8 13c-3 0-4 2-4 7 5 0 7-1 7-4a3 3 0 0 0-3-3z', marcador: 'M9 14l-3 3 2 2 3-3M9 11l4 4 7-7-4-4zM4 21h8', aerosol: 'M8 9h7v12H8zM10 9V5h3v4M17 4h.1M20 3h.1M20 6h.1',
  arcoiris: 'M3 18a9 9 0 0 1 18 0M7 18a5 5 0 0 1 10 0M11 18a1 1 0 0 1 2 0', difumino: 'M4 20l3-8 8-8 5 5-8 8zM12 7l5 5M3 21c4-2 5 1 9-1', borrador: 'M4 15L14 5l6 6-9 9H8zM9 10l6 6M11 20h9',
  balde: 'M5 11l7-7 7 7-7 7zM5 11h14M20 15c2 3 2 5 0 5s-2-2 0-5', gotas: 'M4 20l1-4 8-8 3 3-8 8zM12 7l5 5M14 6l2-2a2 2 0 0 1 4 4l-2 2', linea: 'M5 19L19 5', rectangulo: 'M4 6h16v12H4z',
  circulo: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', sticker: 'M12 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z', espejo: 'M12 3v18M9 7l-6 10h6zM15 7l6 10h-6z', tamano: 'M4 10V4h6M20 14v6h-6M4 4l6 6M20 20l-6-6',
  deshacer: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3', rehacer: 'M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h3', nueva: 'M6 3h9l4 4v14H6zM12 10v7M9 13h6', cuaderno: 'M6 3h13v18H6zM3 7h5M3 12h5M3 17h5',
  capas: 'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
  foto: 'M4 5h16v14H4zM8 10a1 1 0 1 0 0-.1M5 18l5-5 3 3 3-4 4 5', colorear: 'M12 3a9 9 0 1 0 0 18c2 0 1-2 1-3 0-3 8 1 8-6 0-5-4-9-9-9zM8 9h.1M12 7h.1M16 9h.1M7 13h.1', idea: 'M9 18h6M10 21h4M8 15a6 6 0 1 1 8 0v1H8z',
  descargar: 'M12 4v11M7 11l5 5 5-5M4 20h16', taller: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
};
const HERRAMIENTAS = { grafito: 'Grafito', color: 'De color', carbon: 'Carbón', tinta: 'Tinta', pincel: 'Pincel', marcador: 'Marcador', aerosol: 'Aerosol', arcoiris: 'Arcoíris', difumino: 'Difuminar', borrador: 'Borrador', balde: 'Balde', gotas: 'Gotero', linea: 'Línea', rectangulo: 'Cuadro', circulo: 'Círculo', sticker: 'Stickers', espejo: 'Espejo', tamano: 'Tamaño' };
const ACCIONES = { deshacer: 'Deshacer', rehacer: 'Rehacer', nueva: 'Nueva', cuaderno: 'Cuaderno', foto: 'Foto', capas: 'Capas', colorear: 'Colorear', idea: 'Idea', descargar: 'Descargar', taller: 'Talleres' };
const PRIMARIOS = { Rojo: '#e5162b', Amarillo: '#ffdc00', Azul: '#0a4fd6' };
const COMUNES = ['#111111', '#ffffff', '#8a8a8a', '#ff8a1f', '#1f9d45', '#7a35c9', '#7a4a2b', '#f0c39c'];
const boton = (id, txt) => `<button data-id="${id}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[id]}"/></svg>${txt}</button>`;
$('herramientas').innerHTML = Object.entries(HERRAMIENTAS).map(e => boton(...e)).join('');
$('acciones').innerHTML = Object.entries(ACCIONES).map(e => boton(...e)).join('');
$('grados').innerHTML = GRADOS.map((g, i) => `<button data-g="${i}" style="--t:${Motor.grafito(i).fuerza}">${g}</button>`).join('');
const muestra = (c, n) => `<button data-c="${c}" style="--c:${c}" aria-label="${n}"></button>`;
$('primarios').innerHTML = Object.entries(PRIMARIOS).map(([n, c]) => muestra(c, n)).join('');
const acc = id => $('acciones').querySelector(`[data-id=${id}]`);

let tema = null, pagina = null, util = 'grafito', previa = 'color', color = '#111111', gradoActual = 12, espejo = false, sticker = 0;
let rehechos = [], activo = null, modo = null;

/* ---------- memoria del aparato ---------- */
const recordar = { leer(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, poner(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const base = new Promise((ok, mal) => {
  // Si cambia la forma de guardar: subir la versión, crear aquí lo que falte y convertir las hojas viejas en alDia().
  const r = indexedDB.open('cuadernos', 2);
  r.onupgradeneeded = () => { for (const n of ['paginas', 'indice', 'stickers']) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
});
base.catch(() => {});
const bd = async (tiendas, modo, f) => {
  const d = await base;
  return new Promise((ok, mal) => { const t = d.transaction(tiendas, modo), r = f(...tiendas.map(n => t.objectStore(n))); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => mal(t.error); });
};
const aBlob = c => new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('sin imagen')), 'image/png'));
let reloj = null, cola = Promise.resolve(), falloAvisado = false;
function cambio() { pagina.cambiada = Date.now(); clearTimeout(reloj); reloj = setTimeout(guardar, 700); }
// Único punto donde se guarda una hoja; después avisa a la copia en Drive (nube.js).
function guardar() {
  clearTimeout(reloj); reloj = null;
  const p = pagina; if (!p || !p.cambiada) return cola;
  const copia = { id: p.id, tema: p.tema, cambiada: p.cambiada, ops: p.ops.slice(), capas: p.capas.map(c => ({ ...c })), activa: p.activa, foto: p.foto && { ...p.foto } };
  const m = nuevo(480, 360); m.imageSmoothingQuality = 'high'; const todo = componer(); m.drawImage(todo, 0, 0, 480, 360); todo.width = 0;
  const mini = m.canvas.toDataURL('image/png'), png = [...p.sucias].filter(k => lienzos.has(k)).map(k => [k, aBlob(lienzos.get(k).canvas)]); p.sucias.clear();
  return cola = cola.then(async () => {
    for (const [k, b] of png) p.blobs[k] = await (await b).arrayBuffer(); // bytes y no Blob: WebKit no siempre deja guardar Blob
    copia.blobs = Object.fromEntries(p.capas.filter(c => p.blobs[c.id]).map(c => [c.id, p.blobs[c.id]]));
    await bd(['paginas', 'indice'], 'readwrite', (a, b) => { a.put(copia); b.put({ id: p.id, tema: p.tema, cambiada: p.cambiada, mini }); });
    document.body.dataset.guardado = copia.cambiada; Nube.avisar();
  }).catch(() => { if (!falloAvisado) { falloAvisado = true; avisar('Este navegador no deja guardar las hojas. Descargue el dibujo para no perderlo.', 8000); } });
}
addEventListener('visibilitychange', () => { if (document.hidden && reloj) guardar(); });

/* ---------- avisos, panel y barra ---------- */
let tAviso;
function avisar(t, ms = 2800) { $('aviso').textContent = t; clearTimeout(tAviso); tAviso = setTimeout(() => $('aviso').textContent = '', ms); }
function abrirPanel(t, clase = '') { $('titulo').textContent = t; $('lista').className = clase; $('lista').replaceChildren(); if (!$('panel').open) $('panel').showModal(); }
const cerrarPanel = () => { if ($('panel').open) $('panel').close(); };
$('cerrar').onclick = cerrarPanel;
$('panel').onclick = e => { if (e.target === $('panel')) cerrarPanel(); };
const el = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e; };
function carta(html, texto, alTocar, donde = $('lista')) { const b = el('button', { className: 'carta', innerHTML: html, onclick: alTocar }); b.append(texto); donde.append(b); return b; }
const deslizador = (id, txt, min, max, valor, f) => el('label', {}, txt, el('input', { id, type: 'range', min, max, value: valor, oninput: e => f(+e.target.value) }));
function barra(...cosas) { $('barra').replaceChildren(...cosas); $('barra').hidden = !cosas.length; }

/* ---------- arte vectorial de los temas ---------- */
const svgSticker = (i, t = tema) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 106 106" width="848" height="848" fill="none" stroke="${TEMAS[t].lapiz}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${TEMAS[t].stickers[i][1]}</svg>`;
const svgLamina = (i, t = tema) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="${W}" height="${H}" fill="none" stroke="#222" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${TEMAS[t].laminas[i][1]}</svg>`;
const arte = {};
const cargarArte = Promise.all(Object.keys(TEMAS).flatMap(t => [['stickers', svgSticker], ['laminas', svgLamina]].flatMap(([k, f]) => TEMAS[t][k].map((_, i) => {
  const im = arte[t + k + i] = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(f(i, t)); return im.decode().catch(() => {});
}))));
Motor.conArte({ sticker: (c, o, x, y, d) => c.drawImage(arte[o.tema + 'stickers' + o.i], x, y, d, d), lamina: (c, o, x, y, w, h) => c.drawImage(arte[o.tema + 'laminas' + o.i], x, y, w, h) });

/* ---------- la hoja como lista de operaciones ---------- */
const MAX_CAPAS = 6, lienzos = new Map(), claves = new Map();
const capa = (k = pagina.activa) => pagina.capas.find(c => c.id === k);
const opsDe = (k, p = pagina) => p.ops.filter(o => o.k === k);
const capaNueva = n => ({ id: 'c' + Date.now() + (Math.random() * 1e4 | 0), nombre: `Capa ${n}`, n, ver: true, alfa: 1 });
const laminaVisible = () => { for (const c of pagina.capas) if (c.ver) { const m = Motor.laminaDe(opsDe(c.id)); if (m) return m; } return null; };
function verLamina() { lc.clearRect(0, 0, W, H); const m = laminaVisible(); if (m) lc.drawImage(arte[m.tema + 'laminas' + m.i], 0, 0, W, H); }
function montarCapas() { // un lienzo por capa, en orden, con el trazo en vivo justo encima de la activa
  const caja = $('pinturas');
  for (const [k, c] of lienzos) if (!capa(k)) { c.canvas.remove(); c.canvas.width = 0; lienzos.delete(k); for (const q of claves.get(k) || []) q.c.canvas.width = 0; claves.delete(k); }
  // El orden va por z-index: en Safari, un lienzo que se mueve dentro de la página deja de verse.
  for (const [i, c] of pagina.capas.entries()) {
    if (!lienzos.has(c.id)) { lienzos.set(c.id, nuevo(W, H)); claves.set(c.id, []); caja.append(lienzos.get(c.id).canvas); }
    const q = lienzos.get(c.id).canvas; q.removeAttribute('id'); q.style.opacity = c.ver ? c.alfa : 0; q.style.zIndex = i * 2;
    if (c.id === pagina.activa) { pc = hoja.pintura = lienzos.get(c.id); q.id = 'pintura'; tc.canvas.style.zIndex = i * 2 + 1; }
  }
  verLamina();
}
function clave(k) { // copia rápida cada 12 pasos, para que deshacer no tenga que rehacer toda la capa
  const n = opsDe(k).length, l = claves.get(k), u = l.at(-1); if (u && n - u.n < 12) return;
  let c = null; if ([...claves.values()].flat().length > 5) c = (l.length ? l : [...claves.values()].find(x => x.length)).shift().c;
  c ||= nuevo(W, H); c.clearRect(0, 0, W, H); c.drawImage(lienzos.get(k).canvas, 0, 0); l.push({ n, c });
}
function anotar(op, yaPintada) {
  op.k = pagina.activa; if (!yaPintada) Motor.ejecutar(hoja, op);
  pagina.ops.push(op); pagina.sucias.add(op.k); rehechos = []; clave(op.k); verLamina(); botones(); cambio();
}
function repintar(k = pagina.activa) {
  const ops = opsDe(k), l = claves.get(k), h = { ...hoja, pintura: lienzos.get(k) }; while (l.length && l.at(-1).n > ops.length) l.pop();
  const u = l.at(-1); Motor.limpiar(h); if (u) h.pintura.drawImage(u.c.canvas, 0, 0);
  for (let i = u ? u.n : 0; i < ops.length; i++) Motor.ejecutar(h, ops[i]);
  pagina.sucias.add(k); verLamina();
}
function deshacer() { if (ocupado() || !pagina.ops.length) return; const op = pagina.ops.pop(); rehechos.push(op); repintar(op.k); botones(); cambio(); }
function rehacer() {
  if (ocupado() || !rehechos.length) return; const op = rehechos.pop(); pagina.ops.push(op);
  Motor.ejecutar({ ...hoja, pintura: lienzos.get(op.k) }, op); pagina.sucias.add(op.k); clave(op.k); verLamina(); botones(); cambio();
}
const ocupado = () => activo !== null || modo;
function componer(k = 1, conFoto = false, fondo = true) { // todas las capas visibles en una sola imagen
  const x = nuevo(W * k, H * k); if (fondo) { x.fillStyle = '#fff'; x.fillRect(0, 0, W * k, H * k); }
  if (conFoto && pagina.foto?.ver && !pagina.foto.lineas) x.drawImage(fc.canvas, 0, 0);
  const l = k === 1 ? null : Motor.lienzo(W * k, H * k);
  for (const c of pagina.capas) if (c.ver) {
    if (l) { Motor.limpiar(l); for (const o of opsDe(c.id)) Motor.ejecutar(l, o, { s: k, x: 0, y: 0 }); }
    x.globalAlpha = c.alfa; x.drawImage((l ? l.pintura : lienzos.get(c.id)).canvas, 0, 0);
  }
  x.globalAlpha = 1; if (l) Motor.soltarLienzo(l);
  const m = laminaVisible(); if (m) x.drawImage(arte[m.tema + 'laminas' + m.i], 0, 0, W * k, H * k);
  return x.canvas;
}
// Cualquier hoja guardada a una imagen, sin abrirla
function dibujarHoja(p) {
  const x = nuevo(W, H), l = Motor.lienzo(W, H); let m = null; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  for (const c of p.capas) if (c.ver) { const ops = opsDe(c.id, p); Motor.limpiar(l); for (const o of ops) Motor.ejecutar(l, o); x.globalAlpha = c.alfa; x.drawImage(l.pintura.canvas, 0, 0); m ||= Motor.laminaDe(ops); }
  x.globalAlpha = 1; Motor.soltarLienzo(l); if (m) x.drawImage(arte[m.tema + 'laminas' + m.i], 0, 0, W, H); return x.canvas;
}
// Una hoja entera como lista de operaciones para copiarla en otra, respetando sus capas.
function aplanar(p) {
  const v = p.capas.filter(c => c.ver && opsDe(c.id, p).length);
  return v.length === 1 && v[0].alfa === 1 ? opsDe(v[0].id, p) : v.map(c => ({ t: 'grupo', ops: opsDe(c.id, p), s: 1, x: 0, y: 0, alfa: c.alfa }));
}
function botones() {
  acc('deshacer').disabled = !pagina?.ops.length; acc('rehacer').disabled = !rehechos.length;
  for (const b of $('herramientas').children) if (b.dataset.id !== 'tamano') b.setAttribute('aria-pressed', b.dataset.id === 'espejo' ? espejo : b.dataset.id === util);
  for (const b of document.querySelectorAll('.muestras button')) b.setAttribute('aria-pressed', b.dataset.c === color);
  for (const b of $('grados').children) b.setAttribute('aria-pressed', +b.dataset.g === gradoActual);
  $('grupo-grafito').hidden = util !== 'grafito'; $('grupo-color').hidden = util === 'grafito';
  $('abrir-rueda').style.setProperty('--actual', color);
}

/* ---------- hojas del cuaderno ---------- */
let turno = 0;
function mostrarPagina(p) {
  cancelarModo(); pagina = p; p.sucias = new Set(); p.blobs ||= {}; rehechos = []; verVista(1, 0, 0); tc.clearRect(0, 0, W, H); montarCapas();
  recordar.poner('hoja-' + tema, p.id); verFoto(); botones();
}
function hojaNueva(ops = []) {
  guardar(); turno++; const c = capaNueva(1); for (const o of ops) o.k = c.id;
  mostrarPagina({ id: Date.now() + Math.random(), tema, ops, capas: [c], activa: c.id, foto: null, cambiada: 0 }); repintar(); if (ops.length) cambio(); botones();
}
async function alDia(p) { // hojas guardadas por versiones anteriores, sin capas y con la foto como Blob
  if (!p.capas) { const c = capaNueva(1); p.capas = [c]; p.activa = c.id; p.blobs = {}; for (const o of p.ops) o.k = c.id; }
  if (p.foto?.blob) { p.foto.bytes = await p.foto.blob.arrayBuffer(); delete p.foto.blob; }
  return p;
}
async function abrirPagina(id) {
  await guardar(); const n = ++turno, t = tema, p = await bd(['paginas'], 'readonly', s => s.get(id));
  if (!p || n !== turno || t !== tema) return false;
  await alDia(p);
  const bm = {}; for (const c of p.capas) try { bm[c.id] = await createImageBitmap(new Blob([p.blobs[c.id]], { type: 'image/png' })); } catch {}
  if (n !== turno || t !== tema) return false;
  mostrarPagina(p);
  for (const c of p.capas) if (bm[c.id]) { lienzos.get(c.id).drawImage(bm[c.id], 0, 0); clave(c.id); } else if (opsDe(c.id).length) repintar(c.id);
  verLamina(); botones(); document.body.dataset.abierta = id; return true;
}

/* ---------- capas ---------- */
function verCapas() {
  abrirPanel('Capas', 'lineal'); const pon = (f, guarda = true) => () => { f(); montarCapas(); botones(); if (guarda) cambio(); verCapas(); };
  if (pagina.capas.length < MAX_CAPAS) $('lista').append(el('button', { className: 'opcion', id: 'capa-nueva', textContent: 'Agregar una capa encima', onclick: pon(() => { const c = capaNueva(Math.max(...pagina.capas.map(x => x.n)) + 1); pagina.capas.splice(pagina.capas.indexOf(capa()) + 1, 0, c); pagina.activa = c.id; }) }));
  [...pagina.capas].reverse().forEach(c => {
    const i = pagina.capas.indexOf(c), m = nuevo(192, 144); m.drawImage(lienzos.get(c.id).canvas, 0, 0, 192, 144); const lam = Motor.laminaDe(opsDe(c.id)); if (lam) m.drawImage(arte[lam.tema + 'laminas' + lam.i], 0, 0, 192, 144);
    const mover = d => pon(() => { pagina.capas.splice(i, 1); pagina.capas.splice(i + d, 0, c); });
    const borrar = el('button', { textContent: 'Borrar', disabled: pagina.capas.length < 2, onclick() {
      if (!borrar.dataset.ok) { borrar.dataset.ok = 1; borrar.textContent = '¿Seguro? Toque otra vez'; return; }
      pon(() => { pagina.capas.splice(i, 1); pagina.ops = pagina.ops.filter(o => o.k !== c.id); rehechos = []; if (pagina.activa === c.id) pagina.activa = pagina.capas[Math.max(0, i - 1)].id; })();
    } });
    $('lista').append(el('div', { className: 'capa' + (c.id === pagina.activa ? ' activa' : '') }, el('img', { src: m.canvas.toDataURL(), alt: '' }),
      el('button', { className: 'nombre', textContent: c.nombre + (c.id === pagina.activa ? ' (dibujando aquí)' : ''), onclick: pon(() => { pagina.activa = c.id; c.ver = true; }) }),
      deslizador('alfa-' + c.id, 'Transparencia', 0, 90, 100 - c.alfa * 100, v => { c.alfa = 1 - v / 100; lienzos.get(c.id).canvas.style.opacity = c.ver ? c.alfa : 0; cambio(); }),
      el('button', { textContent: c.ver ? 'Ocultar' : 'Mostrar', onclick: pon(() => { c.ver = !c.ver; }) }),
      el('button', { textContent: 'Subir', disabled: i === pagina.capas.length - 1, onclick: mover(1) }), el('button', { textContent: 'Bajar', disabled: !i, onclick: mover(-1) }), borrar));
  });
}
Nube.iniciar({
  indice: () => bd(['indice'], 'readonly', s => s.getAll()),
  hoja: async id => { const p = await bd(['paginas'], 'readonly', s => s.get(id)); return p && alDia(p); },
  async png(p) { await cargarArte; const c = dibujarHoja(p), b = await aBlob(c); c.width = 0; return b; },
  async recibir(p) {
    await cargarArte; const c = dibujarHoja(p), m = nuevo(480, 360); m.drawImage(c, 0, 0, 480, 360); c.width = 0; const mini = m.canvas.toDataURL('image/png');
    await bd(['paginas', 'indice'], 'readwrite', (a, b) => { a.put({ ...p, blobs: {} }); b.put({ id: p.id, tema: p.tema, cambiada: p.cambiada, mini }); });
  },
  alCambiar() { if ($('panel').open && $('estado-drive')) textoDrive(); },
});
async function textoDrive() {
  const n = (await Nube.faltan().catch(() => [])).length, e = $('estado-drive'); if (!e) return;
  const cuantas = n === 1 ? 'Falta 1 hoja' : `Faltan ${n} hojas`;
  e.textContent = { permiso: 'Google pide entrar otra vez. Toque «Volver a conectar».', red: `${cuantas}. Se subirán solas cuando haya internet.`, lleno: `${cuantas}. Drive no aceptó la copia: revise si la cuenta tiene espacio.`, subiendo: `Subiendo… ${cuantas.toLowerCase()}.` }[Nube.motivo] || (n ? `${cuantas} por subir.` : 'Todas las hojas están guardadas en Drive, en la carpeta Garabatos.');
  $('drive-conectar').hidden = Nube.motivo !== 'permiso';
}
function verDrive() {
  abrirPanel('Google Drive'); const b = (id, t, f) => el('button', { id, className: 'opcion', textContent: t, onclick: f });
  const abriendo = b => { b.disabled = true; b.textContent = 'Abriendo Google…'; };
  const conectar = async e => { abriendo(e.target); try { await Nube.conectar(); verDrive(); } catch { avisar('No se conectó con Google Drive. Los dibujos siguen guardados en la tableta.', 5000); cerrarPanel(); } };
  if (Nube.entrando) setTimeout(() => $('drive-conectar') && abriendo($('drive-conectar')));
  if (!Nube.activa) return $('lista').append(el('p', { textContent: 'Cada hoja se copia en el Google Drive de quien dibuja en esta tableta. Garabatos solo puede ver los archivos que ella misma crea. Los dibujos también se quedan en la tableta.' }), b('drive-conectar', 'Conectar con Google', conectar));
  $('lista').append(el('p', { id: 'estado-drive' }), b('drive-conectar', 'Volver a conectar', conectar), b('drive-traer', 'Traer dibujos de Drive', traerDeDrive), b('drive-salir', 'Desconectar', async e => { if (!e.target.dataset.ok) { e.target.dataset.ok = 1; e.target.textContent = '¿Seguro? Toque otra vez'; return; } await Nube.salir(); verDrive(); }));
  textoDrive();
}
async function traerDeDrive() {
  abrirPanel('Traer dibujos de Drive'); const nota = el('p', { textContent: 'Buscando…' }); $('lista').append(nota); let l;
  try { l = await Nube.enDrive(); } catch { nota.textContent = 'No se pudo abrir Drive. Revise el internet y pruebe otra vez.'; return; }
  nota.textContent = l.length ? 'Estos dibujos están en Drive y no en esta tableta.' : 'Todos los dibujos de Drive ya están en esta tableta.';
  for (const f of l) { const b = el('button', { className: 'opcion', textContent: `${f.nombre} · ${TEMAS[f.tema]?.saludo || ''}`, onclick: async () => { b.disabled = true; try { await Nube.traer(f); b.textContent = 'Listo, está en el cuaderno'; } catch { b.disabled = false; avisar('No se pudo traer ese dibujo.'); } } }); $('lista').append(b); }
}
async function verCuaderno() {
  abrirPanel('Cuaderno', 'grande'); await guardar();
  let hojas; try { hojas = await bd(['indice'], 'readonly', s => s.getAll()); } catch { hojas = []; }
  hojas = hojas.filter(h => h.tema === tema).sort((a, b) => b.cambiada - a.cambiada); $('lista').replaceChildren();
  if (Nube.disponible) $('lista').append(el('button', { id: 'abrir-drive', className: 'opcion', textContent: 'Google Drive', style: 'grid-column:1/-1', onclick: verDrive }));
  if (!hojas.length) $('lista').append(el('p', { textContent: 'El cuaderno está vacío. Cada dibujo se guarda solo, en su propia hoja.' }));
  for (const h of hojas) {
    const d = el('div', { className: 'pie' }), actual = h.id === pagina.id;
    carta('', actual ? 'Esta hoja' : new Date(h.cambiada).toLocaleDateString('es-CR', { day: 'numeric', month: 'long' }), async () => { cerrarPanel(); if (!actual) await abrirPagina(h.id).catch(() => avisar('No se pudo abrir la hoja.')); }, d)
      .prepend(el('img', { src: h.mini, alt: 'Hoja guardada' }));
    const copiar = el('button', { textContent: 'Copiar en esta hoja', onclick: async () => {
      cerrarPanel(); const n = turno, p = await bd(['paginas'], 'readonly', s => s.get(h.id)).catch(() => null); if (p && n === turno) colocar(aplanar(p), false);
    } });
    const borrar = el('button', { textContent: 'Borrar', onclick: async () => {
      if (!borrar.dataset.ok) { borrar.dataset.ok = 1; borrar.textContent = '¿Seguro? Toque otra vez'; return; }
      if (actual) { clearTimeout(reloj); reloj = null; pagina.cambiada = 0; }
      try { await cola; await bd(['paginas', 'indice'], 'readwrite', (a, b) => { a.delete(h.id); b.delete(h.id); }); d.remove(); if (actual) { hojaNueva(); cerrarPanel(); } } catch { avisar('No se pudo borrar.'); }
    } });
    d.append(el('div', {}, copiar, borrar)); $('lista').append(d);
  }
}

/* ---------- colocar: copiar otro dibujo o cambiar el tamaño ---------- */
function colocar(ops, solo) {
  if (!ops.length) return avisar(solo ? 'Esta capa está en blanco.' : 'Esa hoja está en blanco.');
  cancelarModo();
  const l = Motor.lienzo(W, H); Motor.ejecutar(l, { t: 'grupo', ops, s: 1, x: 0, y: 0 });
  const m = modo = { tipo: 'colocar', solo, ops: ops.slice(), vista: l, s: solo ? 1 : .6, cx: W / 2, cy: H / 2 };
  if (solo) { pc.canvas.style.visibility = 'hidden'; if (Motor.laminaDe(ops)) lc.canvas.style.visibility = 'hidden'; }
  m.pintar = () => { tc.clearRect(0, 0, W, H); const w = W * m.s, h = H * m.s; tc.drawImage(l.pintura.canvas, m.cx - w / 2, m.cy - h / 2, w, h); tc.setLineDash([18, 14]); tc.lineWidth = 4; tc.strokeStyle = '#888'; tc.strokeRect(m.cx - w / 2, m.cy - h / 2, w, h); tc.setLineDash([]); };
  m.op = () => ({ t: 'grupo', ops: m.ops, s: m.s, x: m.cx - W * m.s / 2, y: m.cy - H * m.s / 2, solo });
  m.pintar();
  barra(deslizador('escala', 'Tamaño', 10, 300, m.s * 100, v => { m.s = v / 100; m.pintar(); }),
    el('button', { textContent: 'Listo', className: 'fuerte', onclick() { const op = m.op(); cancelarModo(); anotar(op); } }), el('button', { textContent: 'Cancelar', onclick: cancelarModo }));
  avisar('Arrastre el dibujo para moverlo.');
}
function cancelarModo() {
  if (modo?.tipo === 'colocar') { Motor.soltarLienzo(modo.vista); tc.clearRect(0, 0, W, H); pc.canvas.style.visibility = lc.canvas.style.visibility = ''; }
  modo = null; barra();
}

/* ---------- calcar una foto (todo ocurre en este aparato) ---------- */
let fotoImg = null;
async function verFoto() {
  const p = pagina, f = p.foto; fc.clearRect(0, 0, W, H); fotoImg = null; if (!f) return;
  let im; try { im = await createImageBitmap(new Blob([f.bytes], { type: 'image/jpeg' })); } catch { return; }
  if (pagina !== p) return; fotoImg = im; pintarFoto();
}
function pintarFoto() {
  const f = pagina.foto; fc.clearRect(0, 0, W, H); if (!f || !fotoImg) return;
  fc.canvas.style.opacity = f.ver ? f.opacidad : 0;
  if (f.lineas) { const l = Motor.lienzo(W, H, fc, nuevo(1, 1)); Motor.ejecutar(l, { t: 'relleno', c: '#2456c8', formas: f.formas ||= Motor.lineasDeFoto(fotoImg, f.detalle) }); return; }
  const k = Math.min(W / fotoImg.width, H / fotoImg.height), w = fotoImg.width * k, h = fotoImg.height * k; fc.drawImage(fotoImg, (W - w) / 2, (H - h) / 2, w, h);
}
function barraCalcar() {
  const f = pagina.foto; if (!f) return;
  const b = (t, g, c = '') => el('button', { textContent: t, className: c, onclick() { g(); } }), toca = g => () => { g(); pintarFoto(); cambio(); barraCalcar(); };
  let espera;
  barra(deslizador('opacidad', 'Claridad de la foto', 5, 100, f.opacidad * 100, v => { f.opacidad = v / 100; f.ver = true; pintarFoto(); cambio(); }),
    ...(f.lineas ? [deslizador('detalle', 'Detalle de las líneas', 0, 100, f.detalle * 100, v => { f.detalle = v / 100; clearTimeout(espera); espera = setTimeout(() => { if (pagina.foto !== f) return; f.formas = null; pintarFoto(); cambio(); }, 200); })] : []),
    b(f.lineas ? 'Ver la foto' : 'Ver solo líneas', toca(() => { f.lineas = !f.lineas; f.ver = true; })), b(f.ver ? 'Ocultar foto' : 'Mostrar foto', toca(() => { f.ver = !f.ver; })),
    b('Calcar automáticamente', () => { const r = trazarSola(fotoImg); if (!r) return avisar('No encontré líneas en la foto.'); f.detalle = r.detalle; f.ver = false; pintarFoto(); anotar(r.op); barraLineas(r.op); avisar('Listo: las líneas ya son parte del dibujo.'); }),
    b('Otra foto', () => pedirFoto('calcar')), b('Quitar', () => { pagina.foto = null; verFoto(); cambio(); barra(); }), b('Cerrar', () => barra(), 'fuerte'));
}
// Calcado automático: empieza con detalle medio y lo baja si la foto trae demasiadas líneas sueltas (hojas, pasto).
function trazarSola(im) {
  let detalle = .5, formas = Motor.lineasDeFoto(im, detalle);
  while (formas.length > 350 && detalle > .05) { detalle = Math.max(0, detalle - .15); const f = Motor.lineasDeFoto(im, detalle); if (!f.length) break; formas = f; }
  return formas.length ? { detalle, op: { t: 'relleno', c: '#26262a', formas } } : null;
}
function barraLineas(op) { // después de calcar: más o menos líneas, sin perder lo que ya se dibujó encima
  const f = pagina.foto, p = pagina; let espera;
  barra(deslizador('cuantas', 'Menos o más líneas', 0, 100, f.detalle * 100, v => { clearTimeout(espera); espera = setTimeout(() => {
    if (pagina !== p || ocupado() || !fotoImg) return; const n = p.ops.indexOf(op); if (n < 0) return barra();
    const formas = Motor.lineasDeFoto(fotoImg, v / 100); if (!formas.length) return avisar('Así no queda ninguna línea.');
    f.detalle = v / 100; const k = op.k, i = opsDe(k).indexOf(op), l = claves.get(k); while (l.length && l.at(-1).n > i) l.pop();
    op = p.ops[n] = { ...op, formas }; repintar(k); cambio();
  }, 200); }), el('button', { textContent: 'Listo', className: 'fuerte', onclick: () => barra() }));
}
let paraQue = 'calcar';
const pedirFoto = (que, camara) => { paraQue = que; $(camara ? 'camara' : 'archivo').click(); };
function verFotos() {
  cancelarModo(); if (pagina.foto) return barraCalcar();
  abrirPanel('Usar una foto', 'grande');
  for (const [que, t, d] of [['calcar', 'Calcar a mano', 'La foto queda clarita debajo de la hoja para repasarla con el lápiz.'], ['auto', 'Calcar automáticamente', 'La app traza sola las líneas de la foto en una hoja nueva, lista para pintar y corregir.'], ['digitalizar', 'Digitalizar un dibujo de papel', 'Pasa un dibujo hecho en papel a una hoja nueva, para borrar, pintar y cambiarle el tamaño. Tómele la foto de frente, con buena luz y que solo se vea el papel.']])
    $('lista').append(el('div', { className: 'pie' }, el('h4', { textContent: t }), el('p', { textContent: d, style: 'padding:0' }), ...[[false, 'Escoger foto'], [true, 'Tomar foto']].map(([c, n]) => el('button', { className: 'opcion', textContent: n, id: que + (c ? '-camara' : ''), onclick() { cerrarPanel(); pedirFoto(que, c); } }))));
}
$('archivo').onchange = $('camara').onchange = async e => {
  const a = e.target.files[0], p = pagina; e.target.value = ''; if (!a || !p) return;
  try {
    const im = await createImageBitmap(a);
    if (paraQue === 'digitalizar') {
      avisar('Digitalizando el dibujo…', 20000); await new Promise(r => setTimeout(r, 60)); if (pagina !== p) return;
      const ops = Motor.digitalizar(im); if (!ops.length) return avisar('No encontré un dibujo en la foto. Pruebe con más luz.', 5000);
      hojaNueva(); anotar({ t: 'grupo', ops, s: 1, x: 0, y: 0 }); return avisar('Listo: ya puede borrar, pintar y cambiar el tamaño.', 4000);
    }
    let sola = null;
    if (paraQue === 'auto') {
      avisar('Calcando la foto…', 20000); await new Promise(r => setTimeout(r, 60)); if (pagina !== p) return;
      sola = trazarSola(im); if (!sola) return avisar('No encontré líneas en la foto. Pruebe con otra.', 5000);
      hojaNueva(); anotar(sola.op);
    }
    const auto = !!sola, q = pagina, k = Math.min(1, W / im.width, H / im.height), x = nuevo(Math.max(1, im.width * k | 0), Math.max(1, im.height * k | 0));
    x.drawImage(im, 0, 0, x.canvas.width, x.canvas.height); const bytes = await (await new Promise(r => x.canvas.toBlob(r, 'image/jpeg', .88))).arrayBuffer();
    if (pagina !== q) return;
    q.foto = { bytes, opacidad: .4, detalle: auto ? sola.detalle : .5, ver: !auto, lineas: false }; await verFoto(); cambio(); if (auto) { barraLineas(sola.op); return avisar('Listo: ya puede pintar y corregir las líneas. En Foto puede ver la original.', 5000); }
    barraCalcar(); avisar('Repase la foto con el lápiz. Al final, ocúltela.');
  } catch { avisar('No se pudo abrir esa foto. Pruebe con otra en JPG o PNG.', 5000); }
};

/* ---------- vista: acercar y mover con los dedos ---------- */
const V = { z: 1, x: 0, y: 0 };
function verVista(z, x, y) {
  const r = $('papel'), w = r.clientWidth, h = r.clientHeight; z = Math.max(1, Math.min(8, z));
  V.z = z; V.x = Math.min(0, Math.max(w - w * z, x)); V.y = Math.min(0, Math.max(h - h * z, y));
  $('vista').style.transform = z === 1 ? '' : `translate(${V.x}px,${V.y}px) scale(${z})`; $('ver-todo').hidden = z === 1;
}
$('ver-todo').onclick = () => verVista(1, 0, 0);
addEventListener('resize', () => verVista(1, 0, 0));
$('papel').addEventListener('wheel', e => { e.preventDefault(); const r = $('papel').getBoundingClientRect(), z = Math.max(1, Math.min(8, V.z * Math.exp(-e.deltaY / 400))), x = e.clientX - r.left, y = e.clientY - r.top; verVista(z, x - (x - V.x) * z / V.z, y - (y - V.y) * z / V.z); }, { passive: false });
// en iPad, evita que Safari tome el gesto
$('vista').addEventListener('touchstart', e => e.preventDefault(), { passive: false });

/* ---------- entrada: lápiz, dedo o ratón ---------- */
const dedos = new Map(); let gesto = null, hayLapiz = false, trazador = null, opViva = null, pide = 0;
const grosor = () => +$('tam').value;
function punto(e) {
  const r = $('vista').getBoundingClientRect(), pluma = e.pointerType === 'pen';
  const inc = pluma ? Math.max(0, Math.min(1, (Math.max(Math.abs(e.tiltX || 0), Math.abs(e.tiltY || 0)) - 45) / 20)) : 0; // solo el lápiz muy acostado sombrea ancho
  return [Math.round((e.clientX - r.left) * W / r.width * 10) / 10, Math.round((e.clientY - r.top) * H / r.height * 10) / 10, pluma ? Math.round((e.pressure || .05) * 100) / 100 : .5, Math.round(inc * 100) / 100];
}
const FORMAS = ['linea', 'rectangulo', 'circulo'];
function previo() { // vista previa de formas y stickers
  tc.clearRect(0, 0, W, H); const o = opViva;
  if (o.propio) { const { caja: c, im } = o.propio, k = o.g / Math.max(c.w, c.h); tc.drawImage(im, o.x - c.w * k / 2, o.y - c.h * k / 2, c.w * k, c.h * k); } else Motor.ejecutar({ ...hoja, pintura: tc }, o);
}
function empezar(e) {
  const p = punto(e); if (!modo && util !== 'gotas' && !capa().ver) return avisar('Esta capa está oculta. Muéstrela en Capas para dibujar en ella.'); activo = e.pointerId;
  if (modo?.tipo === 'colocar') { modo.desde = [p[0] - modo.cx, p[1] - modo.cy]; return; }
  if (util === 'balde') { activo = null; return rellenar(p); }
  if (util === 'gotas') return gotear(p);
  const comun = { t: util, c: color, g: grosor(), esp: espejo };
  if (FORMAS.includes(util)) opViva = { ...comun, pts: [p[0], p[1], p[0], p[1]] };
  else if (util === 'sticker') opViva = { ...comun, tema, ...(typeof sticker === 'object' ? { propio: sticker } : { i: sticker }), g: 120 + grosor() * 7, x: p[0], y: p[1] };
  else { opViva = { ...comun, pts: [...p], sem: Math.random() * 1e9 | 0, gr: gradoActual }; trazador = new Motor.Trazador(hoja, opViva, { s: 1, x: 0, y: 0 }); trazador.punto(...p); trazador.mostrar(); return; }
  previo();
}
function seguir(e, ultimo) {
  const evs = e.getCoalescedEvents?.() || [], ult = punto(e);
  if (modo?.tipo === 'colocar') { modo.cx = ult[0] - modo.desde[0]; modo.cy = ult[1] - modo.desde[1]; pide ||= requestAnimationFrame(() => { pide = 0; modo?.pintar?.(); }); return; }
  if (util === 'gotas') return gotear(ult);
  if (!opViva) return;
  if (trazador) {
    for (const ev of evs.length ? evs : [e]) { const p = punto(ev), q = opViva.pts; if (ultimo) { p[2] = q.at(-2); p[3] = q.at(-1); } if (Math.hypot(p[0] - q.at(-4), p[1] - q.at(-3)) < 1) continue; q.push(...p); trazador.punto(...p); }
    pide ||= requestAnimationFrame(() => { pide = 0; trazador?.mostrar(); }); return;
  }
  if (opViva.t === 'sticker') { opViva.x = ult[0]; opViva.y = ult[1]; } else { opViva.pts[2] = ult[0]; opViva.pts[3] = ult[1]; }
  previo();
}
function terminar() {
  activo = null; if (modo) return;
  if (util === 'gotas') { usarColor(color); util = previa; botones(); return; }
  if (!opViva) return;
  let op = opViva; opViva = null;
  if (op.propio) { const { caja: c, ops } = op.propio, s = op.g / Math.max(c.w, c.h); op = { t: 'grupo', ops, s, x: op.x - (c.x + c.w / 2) * s, y: op.y - (c.y + c.h / 2) * s }; }
  if (trazador) { trazador.fin(); trazador = null; anotar(op, true); } else { tc.clearRect(0, 0, W, H); anotar(op); }
}
function descartar() { // dos dedos: lo que empezaba era un gesto, no un trazo
  if (trazador || opViva) { trazador = null; opViva = null; tc.canvas.style.opacity = 1; repintar(); }
  activo = null;
}
function rellenar(p) {
  if (p[0] < 0 || p[1] < 0 || p[0] >= W || p[1] >= H) return;
  const formas = Motor.zona(componer(), p[0], p[1]), vacio = pc.getImageData(p[0], p[1], 1, 1).data[3] < 40;
  if (formas.length) anotar({ t: 'relleno', c: color, formas, borde: vacio ? 7 : 4, detras: vacio });
}
let muestrario = null;
function gotear(p) {
  muestrario ||= componer(1, true).getContext('2d'); const d = muestrario.getImageData(Math.max(0, Math.min(W - 1, p[0])), Math.max(0, Math.min(H - 1, p[1])), 1, 1).data;
  color = hex(d[0], d[1], d[2]); botones();
}
const zonaToque = $('vista');
zonaToque.addEventListener('pointerdown', e => {
  if (e.button > 0 || !pagina) return; e.preventDefault(); try { zonaToque.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'pen' && !hayLapiz) { hayLapiz = true; avisar('Lápiz detectado: ahora los dedos solo mueven y acercan la hoja.', 4000); }
  if (e.pointerType === 'touch') {
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (activo !== null && !dedos.has(activo)) return; // el lápiz manda; es la palma
    if (dedos.size > 1 || (hayLapiz && !modo)) { if (activo !== null) descartar(); gesto = null; return; }
  }
  if (activo === null) { muestrario = null; empezar(e); } else if (e.pointerType === 'pen') { descartar(); empezar(e); }
});
zonaToque.addEventListener('pointermove', e => {
  if (e.pointerId === activo) { if (dedos.has(activo)) dedos.set(activo, [e.clientX, e.clientY]); return seguir(e); }
  if (!dedos.has(e.pointerId)) return;
  dedos.set(e.pointerId, [e.clientX, e.clientY]); if (activo !== null) return;
  const q = [...dedos.values()].slice(0, 2), r = $('papel').getBoundingClientRect(), x = q.reduce((a, b) => a + b[0], 0) / q.length - r.left, y = q.reduce((a, b) => a + b[1], 0) / q.length - r.top, d = q.length > 1 ? Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) : 0;
  if (!gesto || gesto.n !== q.length) { gesto = { n: q.length, x, y, d, z: V.z, vx: V.x, vy: V.y }; return; }
  const z = Math.max(1, Math.min(8, d && gesto.d ? gesto.z * d / gesto.d : V.z)); verVista(z, x - (gesto.x - gesto.vx) * z / gesto.z, y - (gesto.y - gesto.vy) * z / gesto.z);
});
for (const n of ['pointerup', 'pointercancel']) zonaToque.addEventListener(n, e => { dedos.delete(e.pointerId); gesto = null; if (e.pointerId !== activo) return; if (n === 'pointerup') seguir(e, true); terminar(); }); // al levantar, el lápiz puede estar más adelante que el último movimiento avisado
zonaToque.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- herramientas y colores ---------- */
$('herramientas').onclick = e => {
  const id = e.target.closest('button')?.dataset.id; if (!id || activo !== null) return;
  if (id === 'tamano') return colocar(opsDe(pagina.activa), true);
  cancelarModo();
  if (id === 'espejo') espejo = !espejo; else { if (id === 'gotas') { if (util !== 'gotas') previa = ['grafito', 'borrador', 'difumino', 'sticker'].includes(util) ? 'color' : util; avisar('Toque el dibujo para copiar ese color.'); } util = id; }
  botones();
  if (id === 'sticker') verStickers();
};
$('tam').oninput = () => $('punto').style.setProperty('--d', 3 + grosor() / 5.5 + 'px'); $('tam').oninput();
$('grados').onclick = e => { const g = e.target.dataset.g; if (g) { gradoActual = +g; botones(); } };
$('grupo-color').onclick = e => { const c = e.target.dataset.c; if (c) usarColor(c); };
function usarColor(c) { color = c; if (['borrador', 'difumino', 'sticker', 'grafito'].includes(util)) util = 'color'; if (!document.querySelector(`.muestras [data-c="${c}"]`)) { const b = $('colores').lastElementChild; b.dataset.c = c; b.style.setProperty('--c', c); } botones(); }

/* stickers del tema y los que hacen ellos con sus dibujos */
function recorte() { // la hoja sin fondo, recortada a lo dibujado
  const c = componer(1, false, false), m = nuevo(480, 360); m.drawImage(c, 0, 0, 480, 360); const d = m.getImageData(0, 0, 480, 360).data; let x0 = 480, y0 = 360, x1 = -1, y1 = -1;
  for (let y = 0; y < 360; y++) for (let x = 0; x < 480; x++) if (d[(y * 480 + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return x1 < 0 ? null : { c, caja: { x: Math.max(0, x0 * 4 - 6), y: Math.max(0, y0 * 4 - 6), w: (x1 - x0 + 1) * 4 + 12, h: (y1 - y0 + 1) * 4 + 12 } };
}
async function verStickers() {
  const t = tema, usar = s => { sticker = s; cerrarPanel(); avisar('Toque la hoja para pegarlo. El grosor cambia el tamaño.'); };
  abrirPanel('Stickers'); TEMAS[t].stickers.forEach(([n], i) => carta(svgSticker(i), n, () => usar(i)));
  $('lista').append(el('h4', { textContent: 'Hechos por usted' }), el('button', { className: 'opcion', id: 'hacer-sticker', textContent: 'Hacer un sticker con esta hoja', onclick: async () => {
    const r = recorte(); if (!r) return avisar('La hoja está en blanco. Dibuje algo primero.'); const { c, caja } = r, k = Math.min(1, 512 / Math.max(caja.w, caja.h)), m = nuevo(Math.ceil(caja.w * k), Math.ceil(caja.h * k));
    m.imageSmoothingQuality = 'high'; m.drawImage(c, caja.x, caja.y, caja.w, caja.h, 0, 0, m.canvas.width, m.canvas.height);
    try { await bd(['stickers'], 'readwrite', s => s.put({ id: Date.now(), tema: t, ops: aplanar(pagina), caja, mini: m.canvas.toDataURL() })); verStickers(); } catch { avisar('No se pudo guardar el sticker.'); }
  } }));
  let l = []; try { l = await bd(['stickers'], 'readonly', s => s.getAll()); } catch {}
  if (tema !== t || $('titulo').textContent !== 'Stickers') return;
  for (const s of l.filter(s => s.tema === t).reverse()) {
    const d = el('div', { className: 'pie propio' }), im = el('img', { src: s.mini, alt: 'Sticker propio', style: 'object-fit:contain' }); s.im = im.cloneNode(); carta('', '', () => usar(s), d).prepend(im);
    const x = el('button', { textContent: 'Borrar', async onclick() { if (!x.dataset.ok) { x.dataset.ok = 1; x.textContent = '¿Seguro?'; return; } try { await bd(['stickers'], 'readwrite', q => q.delete(s.id)); if (sticker === s) sticker = 0; d.remove(); } catch {} } });
    d.append(x); $('lista').append(d);
  }
}

/* círculo de color: el ángulo es el tono, la distancia al centro es la fuerza */
const deHsv = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))); }; return [f(5), f(3), f(1)]; };
const aHsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const v = Math.max(r, g, b), c = v - Math.min(r, g, b), h = c ? v === r ? (g - b) / c : v === g ? 2 + (b - r) / c : 4 + (r - g) / c : 0; return [(h * 60 + 360) % 360, v ? c / v : 0, v]; };
$('abrir-rueda').onclick = () => {
  abrirPanel('Círculo de color', 'rueda'); const N = 300; let [h, s, v] = aHsv(...rgb(color)); if (v < .05) v = 1;
  const c = el('canvas', { id: 'rueda', width: N, height: N }), x = c.getContext('2d'), prueba = el('div', { id: 'prueba' }), val = {};
  const mando = (id, txt, max, f) => { const n = el('span'), i = el('input', { id: 'm-' + id, type: 'range', min: 0, max, oninput: () => f(+i.value) }); val[id] = q => { i.value = q; n.textContent = Math.round(q); }; return el('label', {}, txt, i, n); };
  const mezcla = (i, q) => { const a = deHsv(h, s, v); a[i] = q; const n = aHsv(...a); if (n[1]) h = n[0]; if (n[2]) s = n[1]; v = n[2]; pintar(); };
  const pintar = () => {
    const im = x.createImageData(N, N), R = N / 2;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = i - R + .5, dy = j - R + .5, d = Math.hypot(dx, dy) / (R - 2); if (d > 1.01) continue; const [r, g, b] = deHsv((Math.atan2(dy, dx) * 57.29578 + 360) % 360, Math.min(1, d), v), o = (j * N + i) * 4; im.data[o] = r; im.data[o + 1] = g; im.data[o + 2] = b; im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); const a = h / 57.29578; x.beginPath(); x.arc(R + Math.cos(a) * s * (R - 2), R + Math.sin(a) * s * (R - 2), 11, 0, 7); x.lineWidth = 6; x.strokeStyle = '#000'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke();
    const q = deHsv(h, s, v); prueba.style.background = hex(...q); ['r', 'g', 'b'].forEach((k, i) => val[k](q[i])); val.v(v * 100);
  };
  const toca = e => { const r = c.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width * 2 - 1, dy = (e.clientY - r.top) / r.height * 2 - 1; h = (Math.atan2(dy, dx) * 57.29578 + 360) % 360; s = Math.min(1, Math.hypot(dx, dy)); pintar(); };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); toca(e); }; c.onpointermove = e => { if (c.hasPointerCapture(e.pointerId)) toca(e); };
  const usar = el('button', { id: 'usar', textContent: 'Usar este color', onclick() { usarColor(hex(...deHsv(h, s, v))); cerrarPanel(); } }), caja = el('div', { className: 'mandos pie' }, prueba, mando('v', 'Brillo', 100, q => { v = q / 100; pintar(); }), mando('r', 'Rojo', 255, q => mezcla(0, q)), mando('g', 'Verde', 255, q => mezcla(1, q)), mando('b', 'Azul', 255, q => mezcla(2, q)), usar);
  $('lista').append(c, caja); pintar();
};

/* ---------- acciones ---------- */
let ultimaIdea = -1;
const hacer = {
  deshacer, rehacer, cuaderno: verCuaderno,
  nueva() { if (!pagina.ops.length && !pagina.foto) return avisar('Esta hoja ya está en blanco.'); hojaNueva(); avisar('Hoja en blanco. La anterior quedó en el cuaderno.'); },
  foto: verFotos, capas: verCapas,
  idea() { const l = TEMAS[tema].ideas; let i; do i = Math.random() * l.length | 0; while (i === ultimaIdea); ultimaIdea = i; avisar(`${TEMAS[tema].etiquetaIdea}: ${l[i]}`, 9000); },
  colorear() { abrirPanel('Láminas para colorear', 'grande'); TEMAS[tema].laminas.forEach(([n], i) => carta(svgLamina(i), n, () => { cerrarPanel(); hojaNueva([{ t: 'lamina', tema, i }]); })); },
  descargar() {
    if (!pagina.capas.some(c => c.ver && opsDe(c.id).length)) return avisar('La hoja está en blanco.');
    abrirPanel('Descargar el dibujo', 'grande'); const m = nuevo(480, 360); m.drawImage(componer(), 0, 0, 480, 360); const src = m.canvas.toDataURL();
    for (const [f, t] of [['png', `PNG (${W} × ${H})`], ['grande', `PNG grande (${W * 2} × ${H * 2})`], ['pdf', 'PDF tamaño carta, para imprimir'], ['sticker', 'Sticker PNG, sin fondo']]) { const b = carta('', t, () => { cerrarPanel(); bajar(f); }); b.id = 'bajar-' + f; b.prepend(el('img', { src, alt: '' })); }
  },
  async taller() { cancelarModo(); await guardar(); history.replaceState(null, '', '#inicio'); ruta(); },
};
// PDF de una página carta horizontal con el dibujo en alta resolución
async function enPdf(c) {
  const jpg = new Uint8Array(await (await new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('sin imagen')), 'image/jpeg', .95))).arrayBuffer()), w = 744, h = w * c.height / c.width, dib = `q ${w} 0 0 ${h} 24 ${(612 - h) / 2} cm /D Do Q`;
  const partes = [], pos = []; let n = 0; const t = new TextEncoder(), pon = x => { const b = typeof x === 'string' ? t.encode(x) : x; partes.push(b); n += b.length; };
  pon('%PDF-1.4\n');
  [['<< /Type /Catalog /Pages 2 0 R >>'], ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'], ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Resources << /XObject << /D 4 0 R >> >> /Contents 5 0 R >>'],
    [`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, '\nendstream'], [`<< /Length ${dib.length} >>\nstream\n${dib}\nendstream`]]
    .forEach((o, i) => { pos.push(n); pon(`${i + 1} 0 obj\n`); o.forEach(pon); pon('\nendobj\n'); });
  const x = n; pon(`xref\n0 6\n0000000000 65535 f \n${pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`);
  return new Blob(partes, { type: 'application/pdf' });
}
async function bajar(f) {
  const filename = `garabato-${Date.now()}.${f === 'pdf' ? 'pdf' : 'png'}`; let data;
  try {
    let c; if (f === 'sticker') { const r = recorte(), x = nuevo(r.caja.w, r.caja.h); x.drawImage(r.c, -r.caja.x, -r.caja.y); c = x.canvas; } else { if (f !== 'png') { avisar('Preparando el dibujo…', 20000); await new Promise(r => setTimeout(r, 60)); } c = componer(f === 'png' ? 1 : 2); }
    data = f === 'pdf' ? await enPdf(c) : await aBlob(c); c.width = 0; avisar('');
  } catch { return avisar('No hubo memoria para ese tamaño. Pruebe el PNG normal.', 5000); }
  if (nativa) { // en la app instalada: hoja de compartir, desde donde se guarda en Fotos
    try {
      const base64 = await new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = mal; r.readAsDataURL(data); });
      const { uri } = await window.Capacitor.nativePromise('Filesystem', 'writeFile', { path: filename, data: base64, directory: 'CACHE' });
      await window.Capacitor.nativePromise('Share', 'share', { title: 'Garabatos', files: [uri] });
    } catch (e) { if (!/cancel/i.test(e?.message || '')) avisar('No se pudo compartir el dibujo.'); }
    return;
  }
  if (descargas) { try { await descargas.save({ filename, data }); } catch { avisar('La descarga no se completó.'); } return; }
  const a = el('a', { href: URL.createObjectURL(data), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}
$('acciones').onclick = e => { const id = e.target.closest('button')?.dataset.id; if (id && activo === null) hacer[id](); };
addEventListener('keydown', e => {
  if (!tema || $('panel').open || !(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase();
  if (k === 'z') { e.preventDefault(); e.shiftKey ? rehacer() : deshacer(); } else if (k === 'y') { e.preventDefault(); rehacer(); }
});
// Dentro de Claude la descarga pasa por su permiso; en un sitio normal es un enlace común.
let descargas = null; const nativa = !!window.Capacitor?.isNativePlatform?.();
if (window.claude?.use) { acc('descargar').hidden = true; window.claude.use('downloads').then(d => { descargas = d; acc('descargar').hidden = !d; }).catch(() => {}); }

/* ---------- temas ---------- */
async function abrirTema(t) {
  if (tema) guardar();
  tema = t; const d = TEMAS[t]; document.body.dataset.tema = t;
  const quien = recordar.leer('nombre-' + t); $('saludo').textContent = quien ? `${d.saludo} · ${quien}` : d.saludo;
  $('fondo').innerHTML = d.fondo; $('mascota').innerHTML = d.mascota;
  $('colores').innerHTML = [...COMUNES, ...d.colores].map((c, i) => muestra(c, `Color ${i + 1}`)).join('');
  util = 'grafito'; color = '#111111'; espejo = false; sticker = 0;
  $('inicio').hidden = true; $('taller').hidden = false; pagina = null; await cargarArte; if (tema !== t) return;
  const id = +recordar.leer('hoja-' + t);
  hojaNueva(); if (id) { const n = turno, antes = pagina; try { if (!await abrirPagina(id) && pagina === antes) recordar.poner('hoja-' + t, antes.id); } catch {} }
}
function ruta() {
  const t = location.hash.slice(1); cerrarPanel();
  if (Object.hasOwn(TEMAS, t)) { if (t !== tema) abrirTema(t); return; }
  if (tema) guardar();
  tema = null; delete document.body.dataset.tema; $('taller').hidden = true; $('inicio').hidden = false;
}
$('puertas').innerHTML = Object.entries(TEMAS).map(([t, d]) => `<section class="puerta" data-tema="${t}">${d.fondo.replaceAll('cielo', 'cielo-' + t)}<div class="figura">${d.mascota}</div><form class="caja"><label>¿Quién dibuja?<input id="nombre-${t}" maxlength="20" autocomplete="off" placeholder="Su nombre"></label><button>${d.saludo}</button></form></section>`).join('');
for (const s of document.querySelectorAll('.puerta')) {
  const t = s.dataset.tema, i = $('nombre-' + t); i.value = recordar.leer('nombre-' + t);
  i.oninput = () => recordar.poner('nombre-' + t, i.value.trim());
  s.querySelector('form').onsubmit = e => { e.preventDefault(); history.replaceState(null, '', '#' + t); ruta(); };
}
if (!window.claude && !nativa && location.protocol === 'https:') navigator.serviceWorker?.register('sw.js').catch(() => {}); // para abrir sin internet
addEventListener('hashchange', ruta); navigator.storage?.persist?.().catch(() => {});
ruta();
}
