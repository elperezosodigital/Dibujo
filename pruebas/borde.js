// El difumino no debe dejar color en zonas en blanco junto a los bordes y esquinas. Lo carga prueba.js; devuelve las manchas.
const l = Motor.lienzo(1920, 1440), W = 1920, H = 1440, sal = {};
const op = (t, c, g, xy) => Motor.ejecutar(l, { t, c, g, k: 1, esp: false, sem: 1, gr: 9, pts: xy.flatMap(([x, y]) => [x, y, .9, 0]) });
const cuenta = () => { const d = l.pintura.getImageData(0, 0, W, H).data; let n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x < 500 || x > 1420 || y < 400 || y > 1040) && d[(y * W + x) * 4 + 3]) n++; return n; };
const zonas = { arriba: [[900, 0], [1000, 0]], abajo: [[900, 1440], [1000, 1440]], izquierda: [[0, 700], [0, 800]], derecha: [[1920, 700], [1920, 800]], 'arriba-izq': [[0, 0], [30, 30]], 'arriba-der': [[1920, 0], [1890, 30]], 'abajo-izq': [[0, 1440], [30, 1410]], 'abajo-der': [[1920, 1440], [1890, 1410]] };
for (const [n, [a, b]] of Object.entries(zonas)) for (const fuera of [0, 15, 200]) {
  Motor.limpiar(l); op('tinta', '#e5162b', 90, [[800, 720], [1120, 720]]); op('difumino', '', 60, [[850, 720], [950, 722], [1050, 720]]);
  const e = ([x, y]) => [x === 0 ? -fuera : x === W ? W + fuera : x, y === 0 ? -fuera : y === H ? H + fuera : y];
  op('difumino', '', 60, [e(a), b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]); const m = cuenta(); if (m) sal[n + '+' + fuera] = m;
}
return JSON.stringify(sal);
