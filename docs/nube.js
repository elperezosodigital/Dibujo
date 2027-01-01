// Copia de cada hoja en el Google Drive de quien usa la tableta. La tableta siempre guarda primero;
// Drive recibe un PNG para ver y un archivo para volver a editar, cuando hay internet.
const Nube = (() => {
  // Se llena al registrar la app en Google. No son secretos. Mientras estén vacíos, el botón no aparece.
  const REGISTRO = { android: false, ios: '' };
  const API = 'https://www.googleapis.com/drive/v3/files', SUBIR = 'https://www.googleapis.com/upload/drive/v3/files', CARPETA = 'application/vnd.google-apps.folder';
  const plataforma = window.Capacitor?.getPlatform?.(), nativo = (m, o = {}) => window.Capacitor.nativePromise('Nube', m, { clientId: REGISTRO.ios, ...o });
  let e = { activa: false, subidas: {}, archivos: {} }, casa, corriendo = null, otra = false, reloj = null, motivo = '', entrando = null;
  const disponible = plataforma === 'android' ? REGISTRO.android : plataforma === 'ios' ? !!REGISTRO.ios : false;
  const anotar = () => localStorage.setItem('nube', JSON.stringify(e));
  const poner = m => { motivo = m; casa?.alCambiar?.(); };

  async function pedir(url, op = {}, repetir = true) {
    const { token } = await nativo('token', { interactivo: false }).catch(x => { throw Object.assign(new Error(x?.code || 'token'), { permiso: x?.code === 'PERMISO' }); });
    const r = await fetch(url, { ...op, headers: { ...op.headers, Authorization: 'Bearer ' + token } });
    if (r.status === 401 && repetir) { await nativo('olvidar', { token }); return pedir(url, op, false); }
    if (!r.ok) throw Object.assign(new Error('Drive ' + r.status), { estado: r.status, permiso: r.status === 401 });
    return r;
  }
  const buscar = async q => { const r = []; let p = ''; do { const j = await (await pedir(`${API}?${new URLSearchParams({ q: q + ' and trashed=false', fields: 'nextPageToken,files(id,name,appProperties)', orderBy: 'createdTime', pageSize: 200, ...(p && { pageToken: p }) })}`)).json(); r.push(...j.files); p = j.nextPageToken; } while (p); return r; };
  const tiene = (k, v) => `appProperties has { key='${k}' and value='${v}' }`;
  async function carpeta(tipo, nombre, dentro) {
    if (e.archivos[tipo]) return e.archivos[tipo];
    let f = (await buscar(tiene('tipo', tipo)))[0];
    f ||= await (await pedir(API + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nombre, mimeType: CARPETA, appProperties: { tipo }, ...(dentro && { parents: [dentro] }) }) })).json();
    e.archivos[tipo] = f.id; anotar(); return f.id;
  }
  async function subir(tipo, h, nombre, cuerpo, padre) {
    const k = tipo + h.id, datos = { name: nombre, appProperties: { tipo, hoja: String(h.id), tema: h.tema, cambiada: String(h.cambiada) } };
    const mandar = (id, extra = {}) => {
      const lim = 'garabatos' + Math.random().toString(36).slice(2), b = new Blob([`--${lim}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ ...datos, ...extra })}\r\n--${lim}\r\nContent-Type: ${cuerpo.type}\r\n\r\n`, cuerpo, `\r\n--${lim}--`]);
      return pedir(`${SUBIR}${id ? '/' + id : ''}?uploadType=multipart&fields=id`, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + lim }, body: b });
    };
    const id = e.archivos[k] || (await buscar(`${tiene('hoja', h.id)} and ${tiene('tipo', tipo)}`))[0]?.id;
    let r; if (id) try { r = await mandar(id); } catch (x) { if (x.estado !== 404) throw x; delete e.archivos[k]; } // la borraron en Drive
    r ||= await mandar(null, { parents: [padre] }); e.archivos[k] = (await r.json()).id;
  }
  // Bytes dentro de JSON, para que la foto de calcar viaje con la hoja
  const a64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const aTexto = p => JSON.stringify({ formato: 2, hoja: { id: p.id, tema: p.tema, cambiada: p.cambiada, ops: p.ops, capas: p.capas, activa: p.activa, foto: p.foto && { ...p.foto, formas: undefined, bytes: { b64: a64(p.foto.bytes) } } } });
  const deTexto = t => { const { formato, hoja: p } = JSON.parse(t); if (formato !== 2 || !Array.isArray(p?.ops) || !Array.isArray(p.capas)) throw new Error('formato'); if (p.foto) p.foto.bytes = Uint8Array.from(atob(p.foto.bytes.b64), c => c.charCodeAt(0)).buffer; return p; };
  const fecha = h => new Date(Math.floor(h.id)).toLocaleString('sv-SE').replace(/:/g, '.'); // 2027-01-31 15.04.05, la hora en que se creó

  const faltan = async () => (await casa.indice()).filter(h => e.subidas[h.id] !== h.cambiada);
  async function vuelta() {
    const pendientes = await faltan(); if (!pendientes.length) return poner('');
    if (!navigator.onLine) return poner('red');
    poner('subiendo'); const raiz = await carpeta('carpeta', 'Garabatos'), editar = await carpeta('editables', 'Para editar', raiz);
    for (const h of pendientes) {
      const p = await casa.hoja(h.id); if (!p || !e.activa) continue;
      await subir('dibujo', p, `Dibujo ${fecha(p)}.png`, await casa.png(p), raiz);
      await subir('editable', p, `Dibujo ${fecha(p)}.garabatos.json`, new Blob([aTexto(p)], { type: 'application/json' }), editar);
      e.subidas[p.id] = p.cambiada; anotar(); casa.alCambiar?.();
    }
    poner('');
  }
  function sincronizar() {
    clearTimeout(reloj); reloj = null; if (!disponible || !e.activa) return Promise.resolve();
    if (corriendo) { otra = true; return corriendo; }
    return corriendo = vuelta().catch(x => {
      if (x.estado === 404) { e.archivos = {}; anotar(); } // borraron la carpeta: se crea otra vez en el próximo intento
      poner(x.permiso ? 'permiso' : x.estado === 403 ? 'lleno' : 'red'); if (!x.permiso) reloj = setTimeout(sincronizar, 60000);
    }).finally(() => { corriendo = null; if (otra) { otra = false; sincronizar(); } });
  }
  return {
    disponible, sincronizar, faltan,
    get activa() { return e.activa; }, get motivo() { return motivo; },
    iniciar(c) { casa = c; try { e = { ...e, ...JSON.parse(localStorage.getItem('nube') || '{}') }; } catch {} if (!disponible) return; addEventListener('online', sincronizar); addEventListener('visibilitychange', sincronizar); sincronizar(); },
    avisar() { if (!disponible || !e.activa) return; clearTimeout(reloj); reloj = setTimeout(sincronizar, 15000); }, // espera una pausa para no frenar el lápiz
    get entrando() { return !!entrando; },
    conectar() { return entrando ||= nativo('token', { interactivo: true }).then(() => { e.activa = true; anotar(); sincronizar(); }).finally(() => { entrando = null; }); }, // varios toques abren una sola ventana de Google
    async salir() {
      try { const { token } = await nativo('token', { interactivo: false }); await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ token }) }); } catch {} // retira el permiso en Google
      e = { activa: false, subidas: {}, archivos: {} }; anotar(); clearTimeout(reloj); reloj = null; motivo = ''; await nativo('salir').catch(() => {}); },
    async enDrive() { const l = await buscar(tiene('tipo', 'editable')), aqui = new Set((await casa.indice()).map(h => String(h.id))); return l.filter(f => !aqui.has(f.appProperties.hoja)).map(f => ({ id: f.id, nombre: f.name.replace('.garabatos.json', ''), tema: f.appProperties.tema, hoja: f.appProperties.hoja })); },
    async traer(f) { const p = deTexto(await (await pedir(`${API}/${f.id}?alt=media`)).text()); await casa.recibir(p); e.subidas[p.id] = p.cambiada; e.archivos['editable' + p.id] = f.id; anotar(); },
  };
})();
