'use strict';
/* Motor de dibujo. Una hoja es una lista de operaciones (trazos, rellenos, difuminos, copias) en
   coordenadas de una hoja de ANCHO x ALTO. Nunca se agranda una imagen: para cambiar de tamaño se
   vuelven a ejecutar las operaciones con otra escala, también los difuminos. */
const Motor = (() => {
  const ANCHO = 1920, ALTO = 1440;
  const GRADOS = ['9H', '8H', '7H', '6H', '5H', '4H', '3H', '2H', 'H', 'F', 'HB', 'B', '2B', '3B', '4B', '5B', '6B', '7B', '8B', '9B'];
  const grafito = i => { const t = i / 19; return { fuerza: .1 + .85 * t ** 1.25, ancho: .6 + .9 * t, grano: .62 - .1 * t }; };
  const nuevo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
  const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const hex = (r, g, b) => '#' + (1 << 24 | Math.round(r) << 16 | Math.round(g) << 8 | Math.round(b)).toString(16).slice(1);

  /* ---- grano del papel y puntas ---- */
  const grano = (() => {
    const n = 256, r = azar(7), a = Float32Array.from({ length: n * n }, r), x = nuevo(n, n), im = x.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let s = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) s += a[((j + v + n) % n) * n + (i + u + n) % n] * (u || v ? 1 : 3);
      im.data[(j * n + i) * 4 + 3] = Math.max(0, Math.min(1, (s / 11 - .36) * 3.4)) * 255;
    }
    x.putImageData(im, 0, 0); return x.canvas;
  })();
  const puntas = new Map();
  function punta(color, suave) {
    const k = color + suave; if (puntas.has(k)) return puntas.get(k);
    if (puntas.size > 80) puntas.clear();
    const x = nuevo(64, 64), [r, g, b] = rgb(color), d = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, `rgb(${r} ${g} ${b})`); d.addColorStop(1 - suave, `rgb(${r} ${g} ${b})`); d.addColorStop(1, `rgb(${r} ${g} ${b} / 0)`);
    x.fillStyle = d; x.fillRect(0, 0, 64, 64); puntas.set(k, x.canvas); return x.canvas;
  }

  /* ---- lienzos de trabajo ---- */
  const lienzo = (w, h, pintura, trazo) => ({ w, h, pintura: pintura || nuevo(w, h), trazo: trazo || nuevo(w, h), crudo: nuevo(w, h) });
  const soltarLienzo = l => { for (const k of ['pintura', 'trazo', 'crudo']) l[k].canvas.width = 0; };
  const limpiar = l => { for (const k of ['pintura', 'trazo', 'crudo']) l[k].clearRect(0, 0, l.w, l.h); };

  // alfa: opacidad del trazo entero. punta: se dibuja con estampas que oscurecen al repasar.
  const TRAZOS = {
    grafito: { punta: .5, grano: 1, ancho: .8 }, color: { punta: .45, grano: 1, ancho: 1, fuerza: .8 }, carbon: { punta: .75, grano: 1, ancho: 2.2, fuerza: .85 },
    pincel: { punta: .55, ancho: 2, fuerza: .75 }, tinta: { ancho: 1 }, marcador: { ancho: 2, alfa: .45 }, arcoiris: { ancho: 1.4 }, aerosol: {}, borrador: { ancho: 2 }, difumino: { ancho: 3 },
  };
  const chico = nuevo(16, 16), parche = nuevo(256, 256), mascara = punta('#000000', .9);

  /* Ejecuta un trazo punto por punto. Lo usan igual el dibujo en vivo y el redibujado. */
  class Trazador {
    constructor(l, op, T) {
      Object.assign(this, { l, op, T, u: TRAZOS[op.t], ult: [], resto: 0, ancho: 0, tono: op.sem % 360, r: azar(op.sem), cajas: [null, null], previo: null });
      if (op.t === 'grafito') { const g = grafito(op.gr); this.fuerza = g.fuerza; this.fAncho = g.ancho; this.grano = g.grano; }
      else { this.fuerza = this.u.fuerza; this.fAncho = 1; this.grano = op.t === 'carbon' ? .95 : .7; }
      l.trazo.canvas.style.opacity = this.u.alfa || 1;
    }
    caja(i, x, y, r) { const c = this.cajas[i]; if (!c) this.cajas[i] = [x - r, y - r, x + r, y + r]; else { c[0] = Math.min(c[0], x - r); c[1] = Math.min(c[1], y - r); c[2] = Math.max(c[2], x + r); c[3] = Math.max(c[3], y + r); } }
    copias(x, y, f) { const { T } = this; f(x * T.s + T.x, y * T.s + T.y, 0); if (this.op.esp) f((ANCHO - x) * T.s + T.x, y * T.s + T.y, 1); }
    medida(p, inc) {
      const { op, u } = this; let g = op.g * (u.ancho || 1) * this.fAncho;
      if (['grafito', 'color', 'carbon'].includes(op.t)) g *= (.6 + .8 * p) * (1 + 4 * inc);
      if (op.t === 'pincel') g *= .2 + 1.6 * p;
      if (op.t === 'tinta') g *= .5 + p;
      return Math.max(g, 1);
    }
    punto(x, y, p, inc) {
      const q = this.ult; q.push([x, y, p, inc]);
      if (q.length === 1) { this.tramo(q[0], q[0], [x + .01, y, p, inc]); return; }
      if (q.length === 2) { this.tramo(q[0], q[0], q[1]); return; }
      if (q.length > 3) q.shift();
      this.tramo(...q);
    }
    tramo(a, b, c) { // curva entre los puntos medios, con b de control
      const x0 = (a[0] + b[0]) / 2, y0 = (a[1] + b[1]) / 2, x1 = (b[0] + c[0]) / 2, y1 = (b[1] + c[1]) / 2, { op, u } = this;
      const meta = this.medida(c[2], c[3]), antes = this.ancho || meta, largo = Math.hypot(x1 - b[0], y1 - b[1]) + Math.hypot(b[0] - x0, b[1] - y0);
      this.ancho = antes + (meta - antes) * Math.min(1, .25 + largo / 60);
      if (!u.punta && op.t !== 'aerosol' && op.t !== 'difumino') return this.linea(x0, y0, b[0], b[1], x1, y1, largo);
      const paso = op.t === 'aerosol' ? Math.max(4, op.g * .35) : op.t === 'difumino' ? Math.max(2, this.ancho * .1) : Math.max(.7, this.ancho * .16);
      const n = Math.max(2, Math.ceil(largo / 2)); let px = x0, py = y0;
      if (!this.previo) { this.previo = [x0, y0]; this.estampa(x0, y0, antes, c); }
      for (let i = 1; i <= n; i++) {
        const t = i / n, v = 1 - t, x = v * v * x0 + 2 * v * t * b[0] + t * t * x1, y = v * v * y0 + 2 * v * t * b[1] + t * t * y1, d = Math.hypot(x - px, y - py);
        let k = paso - this.resto;
        for (; k <= d; k += paso) this.estampa(px + (x - px) * k / d, py + (y - py) * k / d, antes + (this.ancho - antes) * t, c);
        this.resto = d - (k - paso); px = x; py = y;
      }
    }
    linea(x0, y0, cx, cy, x1, y1, largo) {
      const { op, T, l } = this, c = op.t === 'borrador' ? l.pintura : l.trazo;
      if (op.t === 'arcoiris') this.tono = (this.tono + largo / 6) % 360;
      c.globalCompositeOperation = op.t === 'borrador' ? 'destination-out' : 'source-over';
      c.strokeStyle = op.t === 'arcoiris' ? `hsl(${this.tono} 90% 55%)` : op.c; c.lineCap = c.lineJoin = 'round'; c.lineWidth = this.ancho * T.s;
      for (const m of op.esp ? [x => x, x => ANCHO - x] : [x => x]) {
        c.beginPath(); c.moveTo(m(x0) * T.s + T.x, y0 * T.s + T.y); c.quadraticCurveTo(m(cx) * T.s + T.x, cy * T.s + T.y, m(x1) * T.s + T.x, y1 * T.s + T.y); c.stroke();
      }
      c.globalCompositeOperation = 'source-over';
    }
    estampa(x, y, w, c) {
      const { op, T, l } = this;
      if (op.t === 'aerosol') {
        l.trazo.fillStyle = op.c;
        for (let i = 0; i < 12; i++) {
          const a = this.r() * 6.283, r = Math.sqrt(this.r()) * op.g * 1.8, g = 1.2 + this.r() * 2.5;
          this.copias(x + Math.cos(a) * r, y + Math.sin(a) * r, (X, Y) => { l.trazo.beginPath(); l.trazo.arc(X, Y, g * T.s, 0, 6.284); l.trazo.fill(); });
        }
      } else if (op.t === 'difumino') {
        const [ax, ay] = this.previo; this.previo = [x, y]; const pos = [];
        this.copias(ax, ay, (X, Y) => pos.push([X, Y]));
        this.copias(x, y, (X, Y, i) => difuminar(l.pintura, pos[i][0], pos[i][1], X, Y, w * T.s, .25 + .5 * c[2]));
      } else {
        const g = l.crudo, s = punta(op.t === 'grafito' ? '#26262a' : op.c, this.u.punta), d = w * T.s;
        const meta = Math.min(.97, this.fuerza * (.35 + 1.3 * c[2]) * (1 - .5 * c[3]));
        g.globalAlpha = 1 - (1 - meta) ** .25;
        this.copias(x, y, (X, Y, i) => { g.drawImage(s, X - d / 2, Y - d / 2, d, d); this.caja(i, X, Y, d / 2 + 2); });
      }
    }
    mostrar() { // pasa lo crudo al trazo visible, con el grano del papel
      const { l, T } = this, t = l.trazo;
      this.cajas.forEach((b, i) => {
        if (!b) return; this.cajas[i] = null;
        const x = Math.max(0, Math.floor(b[0])), y = Math.max(0, Math.floor(b[1])), w = Math.min(l.w, Math.ceil(b[2])) - x, h = Math.min(l.h, Math.ceil(b[3])) - y;
        if (w <= 0 || h <= 0) return;
        t.clearRect(x, y, w, h); t.drawImage(l.crudo.canvas, x, y, w, h, x, y, w, h);
        if (!this.u.grano) return;
        const p = t.createPattern(grano, 'repeat'); p.setTransform(new DOMMatrix([1.1 * T.s, 0, 0, 1.1 * T.s, T.x, T.y]));
        t.globalCompositeOperation = 'destination-out'; t.globalAlpha = this.grano; t.fillStyle = p; t.fillRect(x, y, w, h);
        t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1;
      });
    }
    fin() {
      const q = this.ult, l = this.l;
      if (q.length > 1) this.tramo(q.at(-2), q.at(-1), q.at(-1));
      this.mostrar();
      l.pintura.globalAlpha = this.u.alfa || 1; l.pintura.drawImage(l.trazo.canvas, 0, 0); l.pintura.globalAlpha = 1;
      l.trazo.clearRect(0, 0, l.w, l.h); l.crudo.clearRect(0, 0, l.w, l.h); l.trazo.canvas.style.opacity = 1;
    }
  }

  // Se borra a mano porque 'copy' deja color de la pasada anterior si lo leído cae fuera de la hoja; y se usa
  // 'copy' porque con 'source-over' el color se destiñe al repetir la mezcla.
  // Mezcla lo que hay en A, suavizado, con lo que hay en B: color = viejo*(1-f) + mezcla*f
  function difuminar(c, ax, ay, bx, by, d, f) {
    const n = parche.canvas.width; if (d < 2) return;
    chico.clearRect(0, 0, 16, 16); chico.globalCompositeOperation = 'copy'; chico.drawImage(c.canvas, ax - d / 2, ay - d / 2, d, d, 0, 0, 16, 16);
    parche.clearRect(0, 0, n, n); parche.globalCompositeOperation = 'copy'; parche.imageSmoothingQuality = 'high'; parche.drawImage(chico.canvas, 0, 0, n, n);
    parche.globalCompositeOperation = 'destination-in'; parche.drawImage(mascara, 0, 0, n, n);
    c.globalAlpha = f; c.globalCompositeOperation = 'destination-out'; c.drawImage(mascara, bx - d / 2, by - d / 2, d, d);
    c.globalCompositeOperation = 'lighter'; c.drawImage(parche.canvas, bx - d / 2, by - d / 2, d, d);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }

  /* ---- una operación completa ---- */
  const UNO = { s: 1, x: 0, y: 0 };
  let arte = { sticker() {}, lamina() {} }; // app.js entrega aquí las imágenes vectoriales de los temas
  function ejecutar(l, op, T = UNO) {
    const c = l.pintura, X = x => x * T.s + T.x, Y = y => y * T.s + T.y;
    if (TRAZOS[op.t]) { const z = new Trazador(l, op, T), p = op.pts; for (let i = 0; i < p.length; i += 4) z.punto(p[i], p[i + 1], p[i + 2], p[i + 3]); z.fin(); return; }
    if (op.t === 'grupo') {
      const g = lienzo(l.w, l.h), U = { s: T.s * op.s, x: X(op.x), y: Y(op.y) };
      for (const o of op.ops) ejecutar(g, o, U);
      const m = laminaDe(op.ops); if (m) arte.lamina(g.pintura, m, U.x, U.y, ANCHO * U.s, ALTO * U.s);
      if (op.solo) c.clearRect(0, 0, l.w, l.h);
      c.globalAlpha = op.alfa ?? 1; c.drawImage(g.pintura.canvas, 0, 0); c.globalAlpha = 1; soltarLienzo(g); return;
    }
    const espejo = f => { c.save(); f(); c.restore(); if (op.esp) { c.save(); c.translate(2 * T.x + ANCHO * T.s, 0); c.scale(-1, 1); f(); c.restore(); } };
    if (op.t === 'sticker') espejo(() => arte.sticker(c, op, X(op.x - op.g / 2), Y(op.y - op.g / 2), op.g * T.s));
    if (op.t === 'linea' || op.t === 'rectangulo' || op.t === 'circulo') espejo(() => {
      const [x0, y0, x1, y1] = op.pts; c.strokeStyle = op.c; c.lineWidth = op.g * T.s; c.lineCap = c.lineJoin = 'round'; c.beginPath();
      if (op.t === 'linea') { c.moveTo(X(x0), Y(y0)); c.lineTo(X(x1), Y(y1)); }
      else if (op.t === 'rectangulo') c.rect(X(Math.min(x0, x1)), Y(Math.min(y0, y1)), Math.abs(x1 - x0) * T.s, Math.abs(y1 - y0) * T.s);
      else c.ellipse(X((x0 + x1) / 2), Y((y0 + y1) / 2), Math.abs(x1 - x0) / 2 * T.s, Math.abs(y1 - y0) / 2 * T.s, 0, 0, 6.284);
      c.stroke();
    });
    if (op.t === 'relleno') {
      const p = new Path2D();
      for (const f of op.formas) { p.moveTo(X(f[0]), Y(f[1])); for (let i = 2; i < f.length; i += 2) p.lineTo(X(f[i]), Y(f[i + 1])); p.closePath(); }
      c.save(); if (op.detras) c.globalCompositeOperation = 'destination-over';
      c.fillStyle = c.strokeStyle = op.c; c.lineJoin = 'round';
      if (op.borde) { c.lineWidth = op.borde * T.s; const g = nuevo(l.w, l.h); g.fillStyle = g.strokeStyle = op.c; g.lineWidth = c.lineWidth; g.lineJoin = 'round'; g.fill(p, 'evenodd'); g.stroke(p); c.drawImage(g.canvas, 0, 0); g.canvas.width = 0; }
      else c.fill(p, 'evenodd');
      c.restore();
    }
  }
  function laminaDe(ops) { let m = null; for (const o of ops) { if (o.t === 'lamina') m = o; else if (o.t === 'grupo' && o.solo) m = null; } return m; }

  /* ---- de píxeles a contornos vectoriales ---- */
  function contornos(mask, w, h, k, tol, minimo = 0) {
    const V = w + 1, sal = new Uint8Array(V * (h + 1)), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { // borde con el interior a la derecha
      if (!on(x, y - 1)) sal[y * V + x] |= 1;
      if (!on(x + 1, y)) sal[y * V + x + 1] |= 2;
      if (!on(x, y + 1)) sal[(y + 1) * V + x + 1] |= 4;
      if (!on(x - 1, y)) sal[(y + 1) * V + x] |= 8;
    }
    const mov = [1, V, -1, -V], formas = [];
    for (let i = 0; i < sal.length; i++) while (sal[i]) {
      let v = i, dir = -1, area = 0; const p = [];
      do {
        let d = -1;
        for (const g of dir < 0 ? [0, 1, 2, 3] : [dir + 1, dir, dir + 3]) if (sal[v] >> (g & 3) & 1) { d = g & 3; break; }
        if (d < 0) break;
        sal[v] &= ~(1 << d);
        const x = v % V, y = v / V | 0; if (d !== dir) p.push(x, y);
        dir = d; v += mov[d]; if (d === 0) area -= y; else if (d === 2) area += y;
      } while (v !== i);
      if (Math.abs(area) >= minimo && p.length > 5) { const f = simplificar(p, tol); if (f.length > 5) formas.push(f.map(n => n * k)); }
    }
    return formas;
  }
  function simplificar(p, tol) { // Douglas-Peucker sobre una forma cerrada
    const n = p.length / 2, deja = new Uint8Array(n); let lejos = 0, m = -1;
    for (let i = 1; i < n; i++) { const d = (p[2 * i] - p[0]) ** 2 + (p[2 * i + 1] - p[1]) ** 2; if (d > m) { m = d; lejos = i; } }
    deja[0] = deja[lejos] = 1; const pila = [[0, lejos], [lejos, n]];
    while (pila.length) {
      const [a, b] = pila.pop(), ax = p[2 * a], ay = p[2 * a + 1], q = b % n, dx = p[2 * q] - ax, dy = p[2 * q + 1] - ay, L = Math.hypot(dx, dy) || 1; let g = tol, k = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((p[2 * i] - ax) * dy - (p[2 * i + 1] - ay) * dx) / L; if (d > g) { g = d; k = i; } }
      if (k > 0) { deja[k] = 1; pila.push([a, k], [k, b]); }
    }
    const r = []; for (let i = 0; i < n; i++) if (deja[i]) r.push(p[2 * i], p[2 * i + 1]); return r;
  }

  // Zona del mismo color alrededor de un punto, a media resolución para que el grano del lápiz no deje escapar el color.
  function zona(compuesta, x, y) {
    const w = ANCHO / 2, h = ALTO / 2, c = nuevo(w, h); c.drawImage(compuesta, 0, 0, w, h);
    const d = c.getImageData(0, 0, w, h).data, i0 = (Math.min(h - 1, y / 2) | 0) * w + (Math.min(w - 1, x / 2) | 0), [r, g, b] = d.subarray(i0 * 4);
    const igual = i => Math.abs(d[i * 4] - r) < 42 && Math.abs(d[i * 4 + 1] - g) < 42 && Math.abs(d[i * 4 + 2] - b) < 42;
    const z = new Uint8Array(w * h), pila = [i0];
    while (pila.length) {
      const i = pila.pop(); if (z[i]) continue;
      const ini = i - i % w, fin = ini + w - 1; let a = i, q = i;
      while (a > ini && !z[a - 1] && igual(a - 1)) a--;
      while (q < fin && !z[q + 1] && igual(q + 1)) q++;
      z.fill(1, a, q + 1);
      for (const s of [-w, w]) { let dentro = false; for (let k = a + s; k <= q + s; k++) { const ok = k >= 0 && k < w * h && !z[k] && igual(k); if (ok && !dentro) pila.push(k); dentro = ok; } }
    }
    return contornos(z, w, h, 2, .8, 6);
  }

  // Líneas de una foto: diferencia de dos desenfoques, y de ahí a contornos. detalle de 0 a 1.
  function lineasDeFoto(img, detalle) {
    const k = Math.min(960 / img.width, 720 / img.height), w = Math.round(img.width * k), h = Math.round(img.height * k), c = nuevo(w, h);
    c.drawImage(img, 0, 0, w, h); const d = c.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    for (let i = 0; i < g.length; i++) g[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2];
    const borroso = (a, s) => {
      const R = Math.ceil(s * 2.5), ker = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * s * s))), sum = ker.reduce((x, y) => x + y);
      const pasa = (e, horizontal) => { const o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let j = -R; j <= R; j++) v += ker[j + R] * (horizontal ? e[y * w + Math.max(0, Math.min(w - 1, x + j))] : e[Math.max(0, Math.min(h - 1, y + j)) * w + x]); o[y * w + x] = v / sum; } return o; };
      return pasa(pasa(a, true), false);
    };
    const a = borroso(g, 2.2 - detalle), b = borroso(g, 5.5 - 2 * detalle), umbral = 9 - 7.5 * detalle, m = new Uint8Array(w * h);
    for (let i = 0; i < m.length; i++) m[i] = b[i] - a[i] > umbral ? 1 : 0;
    const ox = (ANCHO - w * 2) / 2, oy = (ALTO - h * 2) / 2;
    return contornos(m, w, h, 2, .9, 14 + 400 * (1 - detalle) ** 3).map(f => f.map((n, i) => n + (i % 2 ? oy : ox)));
  }

  /* Dibujo de papel a operaciones editables: quita la sombra del papel, agrupa los colores y traza
     el contorno de cada uno. Devuelve un relleno vectorial por color, del más claro al más oscuro. */
  function digitalizar(img) {
    const k = Math.min(1440 / img.width, 1080 / img.height), w = Math.round(img.width * k), h = Math.round(img.height * k), c = nuevo(w, h);
    c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, w, h); const d = c.getImageData(0, 0, w, h).data;
    // papel: en cada cuadro, el color de los píxeles más claros, suavizado entre cuadros vecinos
    const B = 48, bw = Math.ceil(w / B), bh = Math.ceil(h / B), papel = new Float32Array(bw * bh * 3);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const v = []; for (let j = Math.max(0, (y - 1) * B); j < Math.min(h, (y + 2) * B); j += 4) for (let i = Math.max(0, (x - 1) * B); i < Math.min(w, (x + 2) * B); i += 4) { const o = (j * w + i) * 4; v.push([d[o] + d[o + 1] + d[o + 2], o]); }
      v.sort((p, q) => q[0] - p[0]); const t = v.slice(0, Math.max(1, v.length * .25 | 0)); for (const [, o] of t) for (let n = 0; n < 3; n++) papel[(y * bw + x) * 3 + n] += d[o + n] / t.length;
    }
    const claro = [...Array(bw * bh).keys()].map(i => papel[i * 3] + papel[i * 3 + 1] + papel[i * 3 + 2]).sort((a, b) => a - b), medio = claro[claro.length * .7 | 0];
    for (let i = 0; i < bw * bh; i++) { const s = papel[i * 3] + papel[i * 3 + 1] + papel[i * 3 + 2]; if (s < medio * .55) for (let n = 0; n < 3; n++) papel[i * 3 + n] = medio / 3; } // un cuadro muy oscuro es tinta, no papel
    const n = w * h, col = new Uint8ClampedArray(n * 3), tinta = new Uint8Array(n), muestras = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = Math.max(0, Math.min(bw - 1.001, x / B - .5)), fy = Math.max(0, Math.min(bh - 1.001, y / B - .5)), a = fx | 0, b = fy | 0, u = fx - a, v = fy - b, i = y * w + x, A = Math.min(bw - 1, a + 1), C = Math.min(bh - 1, b + 1); let menor = 255;
      for (let m = 0; m < 3; m++) {
        const p = (papel[(b * bw + a) * 3 + m] * (1 - u) + papel[(b * bw + A) * 3 + m] * u) * (1 - v) + (papel[(C * bw + a) * 3 + m] * (1 - u) + papel[(C * bw + A) * 3 + m] * u) * v, q = Math.min(255, d[i * 4 + m] / Math.max(40, p) * 250);
        col[i * 3 + m] = q; menor = Math.min(menor, col[i * 3 + m]);
      }
      if (menor < 205) { tinta[i] = 1; if (menor < 190 && i % 7 === 0) muestras.push([col[i * 3], col[i * 3 + 1], col[i * 3 + 2]]); }
    }
    if (!muestras.length) return [];
    // colores principales: centros lejanos entre sí, y luego k-medias
    const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, r = azar(3), m = muestras.length > 6000 ? Array.from({ length: 6000 }, () => muestras[r() * muestras.length | 0]) : muestras;
    let cen = [m.reduce((a, b) => a[0] + a[1] + a[2] < b[0] + b[1] + b[2] ? a : b)];
    while (cen.length < 10) { const ds = m.map(p => Math.min(...cen.map(q => dist(p, q)))), tot = ds.reduce((a, b) => a + b); let t = r() * tot, i = 0; while (i < ds.length - 1 && (t -= ds[i]) > 0) i++; if (ds[i] < 500) break; cen.push(m[i]); }
    for (let v = 0; v < 8; v++) { const s = cen.map(() => [0, 0, 0, 0]); for (const p of m) { let b = 0; for (let i = 1; i < cen.length; i++) if (dist(p, cen[i]) < dist(p, cen[b])) b = i; s[b][0] += p[0]; s[b][1] += p[1]; s[b][2] += p[2]; s[b][3]++; } cen = s.map((q, i) => q[3] ? q.slice(0, 3).map(z => z / q[3]) : cen[i]); }
    const final = []; for (const q of cen) if (!final.some(f => dist(f, q) < 900)) final.push(q);
    final.sort((a, b) => (b[0] + b[1] + b[2]) - (a[0] + a[1] + a[2]));
    const cual = new Int8Array(n).fill(-1);
    for (let i = 0; i < n; i++) if (tinta[i]) { const p = [col[i * 3], col[i * 3 + 1], col[i * 3 + 2]]; let b = 0; for (let j = 1; j < final.length; j++) if (dist(p, final[j]) < dist(p, final[b])) b = j; cual[i] = b; }
    const f = ANCHO / 1440, ox = (ANCHO - w * f) / 2, oy = (ALTO - h * f) / 2;
    return final.map((q, j) => ({ t: 'relleno', c: hex(...q), borde: 1.6, formas: contornos(cual.map(v => v === j), w, h, f, .9, 10).map(g => g.map((z, i) => Math.round((z + (i % 2 ? oy : ox)) * 10) / 10)) })).filter(o => o.formas.length);
  }

  return { digitalizar, ANCHO, ALTO, GRADOS, TRAZOS, grafito, Trazador, ejecutar, lienzo, soltarLienzo, limpiar, laminaDe, zona, lineasDeFoto, nuevo, rgb, hex, conArte(a) { arte = a; } };
})();
