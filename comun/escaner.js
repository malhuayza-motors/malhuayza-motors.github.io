/* Escáner de documentos y visor de imágenes · Malhuayza Motors
   Uso:
     MMEscaner.editar(archivo, {auto: true})  -> Promise<{blob, ancho, alto} | null>
        Abre el recorte: detecta el documento (auto), deja mover las 4 esquinas o recortar en rectángulo,
        endereza la imagen y permite elegir filtro (Original / Mejorado / Blanco y negro).
     MMEscaner.ver(lista, indice, {acciones})  -> abre el visor a pantalla completa con zoom.
   El reconocimiento usa OpenCV.js; se descarga solo la primera vez que se abre el recorte. */
(function(){
"use strict";

const OPENCV_URLS = [
  "https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js",
  "https://docs.opencv.org/4.10.0/opencv.js"
];
const MAX_LADO = 4096;          // lado máximo con el que se trabaja (calidad completa de un celular)
const MAX_PIX = 16000000;       // límite de lienzo de iPhone (16,7 MP)
const MAX_SALIDA = 4000;        // lado máximo del documento ya recortado
const CALIDAD = 0.92;           // JPEG casi sin pérdida visible

/* ---------- Estilos ---------- */
const css = `
.esc-capa [hidden]{display:none!important}
.esc-capa{position:fixed;inset:0;z-index:9000;background:#0B0D10;color:#F2F4F6;display:flex;flex-direction:column;font-family:var(--f-body,"IBM Plex Sans",Arial,sans-serif);touch-action:none;-webkit-user-select:none;user-select:none}
.esc-barra{display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));background:rgba(0,0,0,.55)}
.esc-barra .t{flex:1;text-align:center;font-weight:600;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.esc-b{font:inherit;font-size:14px;font-weight:600;border-radius:9px;padding:9px 14px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#fff;cursor:pointer;line-height:1.15;white-space:nowrap}
.esc-b.p{background:#D0141C;border-color:#D0141C}
.esc-b[aria-pressed=true]{background:#fff;color:#111;border-color:#fff}
.esc-b:disabled{opacity:.4;cursor:default}
.esc-esc{flex:1;position:relative;overflow:hidden;min-height:0}
.esc-esc canvas.img,.esc-esc img.img{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none}
.esc-esc svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.esc-pie{display:flex;flex-direction:column;gap:8px;padding:10px 12px;padding-bottom:max(12px,env(safe-area-inset-bottom));background:rgba(0,0,0,.55)}
.esc-fila{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.esc-estado{text-align:center;font-size:13px;color:#C9CED4;min-height:18px}
.esc-estado.ok{color:#7EE2A8}.esc-estado.av{color:#FFD27A}
.esc-lupa{position:absolute;width:120px;height:120px;border-radius:50%;border:3px solid #fff;box-shadow:0 6px 20px rgba(0,0,0,.6);pointer-events:none;overflow:hidden;background:#000}
.esc-carga{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px;font-size:14px;color:#D7DBE0;background:rgba(11,13,16,.75)}
.esc-giro{width:34px;height:34px;border:3px solid rgba(255,255,255,.25);border-top-color:#fff;border-radius:50%;margin:0 auto 10px;animation:escg 0.8s linear infinite}
@keyframes escg{to{transform:rotate(360deg)}}
.esc-nav{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;border:0;background:rgba(0,0,0,.5);color:#fff;font-size:24px;cursor:pointer;z-index:2}
.esc-nav.izq{left:8px}.esc-nav.der{right:8px}
.esc-ayuda{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:rgba(0,0,0,.6);padding:5px 10px;border-radius:12px;font-size:12px;color:#D7DBE0;pointer-events:none;white-space:nowrap}
`;
function ponerCss(){ if (document.getElementById("esc-css")) return; const s = document.createElement("style"); s.id = "esc-css"; s.textContent = css; document.head.appendChild(s); }

/* ---------- Utilidades ---------- */
const el = (tag, attrs, html) => { const e = document.createElement(tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function ordenar(pts){
  // Devuelve [arriba-izq, arriba-der, abajo-der, abajo-izq]
  const s = pts.map(p => p.x + p.y), d = pts.map(p => p.y - p.x);
  return [pts[s.indexOf(Math.min(...s))], pts[d.indexOf(Math.min(...d))], pts[s.indexOf(Math.max(...s))], pts[d.indexOf(Math.max(...d))]];
}
function esConvexo(q){
  let signo = 0;
  for (let i = 0; i < 4; i++){
    const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
    const z = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(z) < 1e-6) return false;
    if (!signo) signo = Math.sign(z); else if (Math.sign(z) !== signo) return false;
  }
  return true;
}
// Mueve cada lado del cuadrilátero d píxeles hacia adentro (compensa el engrosamiento de los bordes)
function encoger(q, d){
  if (!d) return q;
  const cx = q.reduce((a, p) => a + p.x, 0) / 4, cy = q.reduce((a, p) => a + p.y, 0) / 4;
  const lineas = q.map((a, i) => {
    const b = q[(i + 1) % 4]; let nx = b.y - a.y, ny = a.x - b.x; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    if ((cx - a.x) * nx + (cy - a.y) * ny < 0){ nx = -nx; ny = -ny; } // normal hacia el centro
    return {x: a.x + nx * d, y: a.y + ny * d, dx: b.x - a.x, dy: b.y - a.y};
  });
  const out = [];
  for (let i = 0; i < 4; i++){
    const l1 = lineas[(i + 3) % 4], l2 = lineas[i];
    const den = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(den) < 1e-9) return q;
    const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / den;
    out.push({x: l1.x + l1.dx * t, y: l1.y + l1.dy * t});
  }
  return out;
}
function areaQ(q){ let a = 0; for (let i = 0; i < 4; i++){ const p = q[i], r = q[(i + 1) % 4]; a += p.x * r.y - r.x * p.y; } return Math.abs(a) / 2; }

/* ---------- OpenCV (carga diferida) ---------- */
let cvPromesa = null;
function cargarScript(url){
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = url; s.async = true; s.onload = res; s.onerror = () => rej(new Error("No se pudo descargar " + url)); document.head.appendChild(s); });
}
function esperarCv(){
  return new Promise((res, rej) => {
    const t0 = Date.now();
    (function mirar(){
      // OJO: el módulo de OpenCV tiene ".then"; si se entrega tal cual a una promesa, esta se queda colgada.
      // Por eso siempre se entrega envuelto en {cv}.
      let c = window.cv;
      if (c && c.Mat){ res({cv: c}); return; }
      if (c && typeof c.then === "function" && !c.__esperando){ c.__esperando = true; c.then(m => { const listo = (m && m.Mat) ? m : window.cv; res({cv: listo}); }); }
      else if (c && !c.__esperando){ c.__esperando = true; const prev = c.onRuntimeInitialized; c.onRuntimeInitialized = () => { if (prev) try { prev(); } catch(e){} res({cv: window.cv}); }; }
      if (Date.now() - t0 > 60000){ rej(new Error("El escáner tardó demasiado en cargar.")); return; }
      setTimeout(mirar, 150);
    })();
  });
}
function cargarCv(){
  if (cvPromesa) return cvPromesa;
  cvPromesa = (async () => {
    if (window.cv && window.cv.Mat) return {cv: window.cv};
    let ultimo;
    for (const u of OPENCV_URLS){
      try { await cargarScript(u); return await esperarCv(); } catch(e){ ultimo = e; }
    }
    throw ultimo || new Error("No se pudo cargar el escáner.");
  })();
  cvPromesa.catch(() => { cvPromesa = null; });
  return cvPromesa;
}

/* ---------- Imagen de origen a lienzo (respeta la orientación de la foto) ---------- */
async function aLienzo(archivo){
  let fuente, w, h, cerrar = () => {};
  try {
    fuente = await createImageBitmap(archivo, {imageOrientation: "from-image"});
    w = fuente.width; h = fuente.height; cerrar = () => fuente.close && fuente.close();
  } catch(e){
    const url = URL.createObjectURL(archivo);
    fuente = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("No se pudo abrir la imagen.")); i.src = url; });
    w = fuente.naturalWidth; h = fuente.naturalHeight; cerrar = () => URL.revokeObjectURL(url);
  }
  let k = Math.min(1, MAX_LADO / Math.max(w, h));
  if (w * h * k * k > MAX_PIX) k = Math.sqrt(MAX_PIX / (w * h));
  const cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const ctx = cv.getContext("2d"); ctx.imageSmoothingQuality = "high"; ctx.drawImage(fuente, 0, 0, cv.width, cv.height);
  cerrar();
  return cv;
}
function girarLienzo(src, sentido){ // sentido 1 = horario, -1 = antihorario
  const c = document.createElement("canvas"); c.width = src.height; c.height = src.width;
  const x = c.getContext("2d");
  if (sentido > 0){ x.translate(c.width, 0); x.rotate(Math.PI / 2); } else { x.translate(0, c.height); x.rotate(-Math.PI / 2); }
  x.drawImage(src, 0, 0);
  return c;
}

/* ---------- Detección del documento ---------- */
function detectar(cv, lienzo){
  const W = lienzo.width, H = lienzo.height;
  const k = Math.min(1, 900 / Math.max(W, H));
  const pc = document.createElement("canvas"); pc.width = Math.round(W * k); pc.height = Math.round(H * k);
  pc.getContext("2d").drawImage(lienzo, 0, 0, pc.width, pc.height);
  const area = pc.width * pc.height;
  const basura = [];
  const M = m => (basura.push(m), m);
  let mejor = null, mejorPuntaje = 0;
  function evaluar(bin, grosor){
    const cont = M(new cv.MatVector()), jer = M(new cv.Mat());
    cv.findContours(bin, cont, jer, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
    for (let i = 0; i < cont.size(); i++){
      const c = cont.get(i);
      const a = cv.contourArea(c);
      if (a < area * 0.12){ c.delete(); continue; }
      const hull = new cv.Mat(); cv.convexHull(c, hull, false, true);
      const per = cv.arcLength(hull, true);
      let quad = null;
      for (const f of [0.02, 0.03, 0.045, 0.06]){
        const ap = new cv.Mat(); cv.approxPolyDP(hull, ap, f * per, true);
        if (ap.rows === 4){ quad = []; for (let j = 0; j < 4; j++) quad.push({x: ap.data32S[j * 2], y: ap.data32S[j * 2 + 1]}); }
        ap.delete(); if (quad) break;
      }
      if (!quad && a > area * 0.25){ // sin 4 lados claros: rectángulo mínimo que lo encierra
        const r = cv.minAreaRect(hull); const v = cv.RotatedRect.points(r);
        quad = v.map(p => ({x: p.x, y: p.y}));
        quad.aprox = true;
      }
      if (quad){
        const q = encoger(ordenar(quad), grosor || 0);
        const aq = areaQ(q);
        // Se prefiere el más grande, pero que no sea simplemente el borde completo de la foto
        const casiTodo = aq > area * 0.97;
        const puntaje = aq * (quad.aprox ? 0.6 : 1) * (casiTodo ? 0.3 : 1);
        if (esConvexo(q) && puntaje > mejorPuntaje){ mejorPuntaje = puntaje; mejor = q; }
      }
      hull.delete(); c.delete();
    }
  }
  try {
    const src = M(cv.imread(pc));
    const gris = M(new cv.Mat()); cv.cvtColor(src, gris, cv.COLOR_RGBA2GRAY);
    const suave = M(new cv.Mat()); cv.GaussianBlur(gris, suave, new cv.Size(5, 5), 0);
    const ker = M(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(5, 5)));
    // 1) Bordes
    const bordes = M(new cv.Mat()); cv.Canny(suave, bordes, 40, 130);
    const dil = M(new cv.Mat()); cv.dilate(bordes, dil, ker, new cv.Point(-1, -1), 2);
    evaluar(dil, 4.5);
    // 2) Papel claro sobre fondo (umbral automático)
    const ot = M(new cv.Mat()); cv.threshold(suave, ot, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
    const cer = M(new cv.Mat()); cv.morphologyEx(ot, cer, cv.MORPH_CLOSE, ker, new cv.Point(-1, -1), 3);
    evaluar(cer, 0);
    // 3) Bordes sobre la saturación (papel blanco sobre mesa de color)
    const hsv = M(new cv.Mat()); cv.cvtColor(src, hsv, cv.COLOR_RGB2HSV);
    const canales = M(new cv.MatVector()); cv.split(hsv, canales);
    const sat = M(canales.get(1)); const sb = M(new cv.Mat()); cv.GaussianBlur(sat, sb, new cv.Size(7, 7), 0);
    const bs = M(new cv.Mat()); cv.Canny(sb, bs, 30, 90);
    const bsd = M(new cv.Mat()); cv.dilate(bs, bsd, ker, new cv.Point(-1, -1), 2);
    evaluar(bsd, 4.5);
  } finally { basura.forEach(m => { try { m.delete(); } catch(e){} }); }
  if (!mejor) return null;
  return mejor.map(p => ({x: Math.max(0, Math.min(W, p.x / k)), y: Math.max(0, Math.min(H, p.y / k))}));
}

/* ---------- Enderezar (perspectiva) ---------- */
function enderezar(cv, lienzo, q){
  const [tl, tr, br, bl] = q;
  let w = Math.max(dist(tl, tr), dist(bl, br)), h = Math.max(dist(tl, bl), dist(tr, br));
  const k = Math.min(1, MAX_SALIDA / Math.max(w, h));
  w = Math.max(10, Math.round(w * k)); h = Math.max(10, Math.round(h * k));
  const src = cv.imread(lienzo), dst = new cv.Mat();
  const a = cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y]);
  const b = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, w, 0, w, h, 0, h]);
  const T = cv.getPerspectiveTransform(a, b);
  try {
    cv.warpPerspective(src, dst, T, new cv.Size(w, h), cv.INTER_CUBIC, cv.BORDER_REPLICATE, new cv.Scalar());
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    cv.imshow(out, dst);
    return out;
  } finally { [src, dst, a, b, T].forEach(m => m.delete()); }
}
function recorteSimple(lienzo, q){ // sin OpenCV: rectángulo que encierra las esquinas
  const xs = q.map(p => p.x), ys = q.map(p => p.y);
  const x = Math.max(0, Math.floor(Math.min(...xs))), y = Math.max(0, Math.floor(Math.min(...ys)));
  const w = Math.min(lienzo.width, Math.ceil(Math.max(...xs))) - x, h = Math.min(lienzo.height, Math.ceil(Math.max(...ys))) - y;
  const out = document.createElement("canvas"); out.width = w; out.height = h;
  out.getContext("2d").drawImage(lienzo, x, y, w, h, 0, 0, w, h);
  return out;
}

/* ---------- Filtros ---------- */
function filtrar(cv, base, modo){
  if (modo === "original" || !cv) return base;
  const src = cv.imread(base), rgb = new cv.Mat(); cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);
  const basura = [src, rgb];
  try {
    // Corrige la iluminación: estima el fondo del papel (sin las letras) y divide
    const k = Math.min(1, 500 / Math.max(base.width, base.height));
    const chico = new cv.Mat(); basura.push(chico);
    cv.resize(rgb, chico, new cv.Size(Math.max(1, Math.round(base.width * k)), Math.max(1, Math.round(base.height * k))), 0, 0, cv.INTER_AREA);
    const ker = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(9, 9)); basura.push(ker);
    const fondo = new cv.Mat(); basura.push(fondo);
    cv.dilate(chico, fondo, ker, new cv.Point(-1, -1), 1);
    cv.medianBlur(fondo, fondo, 21);
    const fondoG = new cv.Mat(); basura.push(fondoG);
    cv.resize(fondo, fondoG, new cv.Size(base.width, base.height), 0, 0, cv.INTER_LINEAR);
    const plano = new cv.Mat(); basura.push(plano);
    cv.divide(rgb, fondoG, plano, 255);
    let res = new cv.Mat(); basura.push(res);
    if (modo === "bn"){
      const g = new cv.Mat(); basura.push(g);
      cv.cvtColor(plano, g, cv.COLOR_RGB2GRAY);
      g.convertTo(res, -1, 1.45, -95);       // texto negro intenso, fondo blanco
    } else {
      plano.convertTo(res, -1, 1.18, -30);   // "Mejorado": más contraste, conserva el color (sellos, logos)
    }
    const out = document.createElement("canvas"); out.width = base.width; out.height = base.height;
    cv.imshow(out, res);
    return out;
  } finally { basura.forEach(m => { try { m.delete(); } catch(e){} }); }
}

/* ---------- Editor de recorte ---------- */
function editar(archivo, opciones){
  opciones = opciones || {};
  ponerCss();
  return new Promise(resolver => {
    const capa = el("div", {class: "esc-capa", role: "dialog", "aria-label": "Recortar documento"});
    capa.innerHTML = `
      <div class="esc-barra"><button class="esc-b" data-a="cancelar" type="button">Cancelar</button><div class="t">Recortar documento</div><button class="esc-b p" data-a="listo" type="button" disabled>Siguiente</button></div>
      <div class="esc-esc"><div class="esc-carga"><div><div class="esc-giro"></div><div class="msg">Abriendo imagen…</div></div></div></div>
      <div class="esc-pie">
        <div class="esc-estado"></div>
        <div class="esc-fila" data-paso="1">
          <button class="esc-b" data-m="libre" aria-pressed="true" type="button">4 esquinas</button>
          <button class="esc-b" data-m="rect" aria-pressed="false" type="button">Rectángulo</button>
          <button class="esc-b" data-a="detectar" type="button">Detectar</button>
          <button class="esc-b" data-a="todo" type="button">Toda</button>
          <button class="esc-b" data-a="girar" type="button" aria-label="Girar">⟳ Girar</button>
        </div>
        <div class="esc-fila" data-paso="2" hidden>
          <button class="esc-b" data-f="original" aria-pressed="true" type="button">Original</button>
          <button class="esc-b" data-f="mejorado" aria-pressed="false" type="button">Mejorado</button>
          <button class="esc-b" data-f="bn" aria-pressed="false" type="button">Blanco y negro</button>
          <button class="esc-b" data-a="girar2" type="button" aria-label="Girar">⟳ Girar</button>
        </div>
      </div>`;
    document.body.appendChild(capa);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    const esc = capa.querySelector(".esc-esc"), carga = capa.querySelector(".esc-carga"), estado = capa.querySelector(".esc-estado");
    const bListo = capa.querySelector('[data-a="listo"]'), titulo = capa.querySelector(".t");
    const setEstado = (t, c) => { estado.textContent = t || ""; estado.className = "esc-estado" + (c ? " " + c : ""); };
    const setCarga = t => { if (t){ carga.hidden = false; carga.querySelector(".msg").innerHTML = t; } else carga.hidden = true; };

    let cv = null, lienzo = null, q = null, modo = "libre", paso = 1, base = null, filtro = "original", vistaRes = null, cerrado = false;
    let disp = {k: 1, ox: 0, oy: 0};
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    const poli = document.createElementNS(svgNS, "polygon");
    poli.setAttribute("fill", "rgba(208,20,28,.18)"); poli.setAttribute("stroke", "#FF3B44"); poli.setAttribute("stroke-width", "2.5"); poli.setAttribute("stroke-linejoin", "round");
    const mascara = document.createElementNS(svgNS, "path"); mascara.setAttribute("fill", "rgba(0,0,0,.45)"); mascara.setAttribute("fill-rule", "evenodd");
    svg.appendChild(mascara); svg.appendChild(poli);
    const tiradores = [0, 1, 2, 3].map(i => {
      const g = document.createElementNS(svgNS, "g"); g.style.cursor = "grab";
      const t = document.createElementNS(svgNS, "circle"); t.setAttribute("r", "26"); t.setAttribute("fill", "transparent");
      const c = document.createElementNS(svgNS, "circle"); c.setAttribute("r", "11"); c.setAttribute("fill", "rgba(255,255,255,.95)"); c.setAttribute("stroke", "#D0141C"); c.setAttribute("stroke-width", "3");
      g.appendChild(t); g.appendChild(c); g.dataset.i = i; svg.appendChild(g); return g;
    });
    const lupa = el("div", {class: "esc-lupa"}); lupa.hidden = true;
    const lupaCv = el("canvas", {width: 240, height: 240}); lupaCv.style.width = lupaCv.style.height = "100%"; lupa.appendChild(lupaCv);

    function cerrar(resultado){
      if (cerrado) return; cerrado = true;
      capa.remove(); document.body.style.overflow = prevOverflow;
      window.removeEventListener("resize", ajustar);
      resolver(resultado);
    }
    function ajustar(){
      if (!lienzo) return;
      const r = esc.getBoundingClientRect(), m = 22;
      const obj = paso === 1 ? lienzo : vistaRes;
      if (!obj) return;
      const k = Math.min((r.width - m * 2) / obj.width, (r.height - m * 2) / obj.height);
      disp = {k, ox: (r.width - obj.width * k) / 2, oy: (r.height - obj.height * k) / 2};
      obj.style.transform = `translate(${disp.ox}px,${disp.oy}px) scale(${k})`;
      if (paso === 1) dibujar();
    }
    const aPant = p => ({x: disp.ox + p.x * disp.k, y: disp.oy + p.y * disp.k});
    function dibujar(){
      if (!q) return;
      const ps = q.map(aPant);
      poli.setAttribute("points", ps.map(p => p.x + "," + p.y).join(" "));
      const r = esc.getBoundingClientRect();
      mascara.setAttribute("d", `M0,0H${r.width}V${r.height}H0Z M${ps.map(p => p.x + "," + p.y).join(" L")}Z`);
      tiradores.forEach((g, i) => g.setAttribute("transform", `translate(${ps[i].x},${ps[i].y})`));
    }
    function cuadroTodo(margen){
      const mx = lienzo.width * margen, my = lienzo.height * margen;
      return [{x: mx, y: my}, {x: lienzo.width - mx, y: my}, {x: lienzo.width - mx, y: lienzo.height - my}, {x: mx, y: lienzo.height - my}];
    }
    function aRect(){
      const xs = q.map(p => p.x), ys = q.map(p => p.y);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      q = [{x: x0, y: y0}, {x: x1, y: y0}, {x: x1, y: y1}, {x: x0, y: y1}];
    }
    async function autoDetectar(){
      if (!cv){ setEstado("El reconocimiento automático no está disponible. Ajusta las esquinas a mano.", "av"); return false; }
      setCarga("Buscando el documento…");
      await new Promise(r => setTimeout(r, 30));
      let d = null;
      try { d = detectar(cv, lienzo); } catch(e){ console.error(e); }
      setCarga(null);
      if (d){ q = d; if (modo === "rect") aRect(); setEstado("Documento detectado. Ajusta las esquinas si hace falta.", "ok"); }
      else { q = cuadroTodo(0.06); if (modo === "rect") aRect(); setEstado("No se detectó el borde. Mueve las esquinas a mano.", "av"); }
      dibujar();
      return !!d;
    }

    /* Arrastre de esquinas con lupa */
    let arrastre = null;
    svg.addEventListener("pointerdown", e => {
      const g = e.target.closest("g[data-i]"); if (!g || paso !== 1) return;
      e.preventDefault(); svg.setPointerCapture(e.pointerId);
      const i = Number(g.dataset.i), r = esc.getBoundingClientRect(), p = aPant(q[i]);
      arrastre = {i, id: e.pointerId, dx: p.x - (e.clientX - r.left), dy: p.y - (e.clientY - r.top)};
      mover(e);
    });
    svg.addEventListener("pointermove", e => { if (arrastre && e.pointerId === arrastre.id) mover(e); });
    const soltar = e => { if (arrastre && e.pointerId === arrastre.id){ arrastre = null; lupa.hidden = true; } };
    svg.addEventListener("pointerup", soltar); svg.addEventListener("pointercancel", soltar);
    function mover(e){
      const r = esc.getBoundingClientRect();
      let x = (e.clientX - r.left + arrastre.dx - disp.ox) / disp.k, y = (e.clientY - r.top + arrastre.dy - disp.oy) / disp.k;
      x = Math.max(0, Math.min(lienzo.width, x)); y = Math.max(0, Math.min(lienzo.height, y));
      const i = arrastre.i;
      if (modo === "rect"){
        // Mantener rectángulo: la esquina opuesta queda fija
        const o = q[(i + 2) % 4];
        const x0 = Math.min(x, o.x), x1 = Math.max(x, o.x), y0 = Math.min(y, o.y), y1 = Math.max(y, o.y);
        q = [{x: x0, y: y0}, {x: x1, y: y0}, {x: x1, y: y1}, {x: x0, y: y1}];
        // reasignar el índice arrastrado a la esquina que ahora ocupa el dedo
        arrastre.i = q.findIndex(p => Math.abs(p.x - x) < 1e-6 && Math.abs(p.y - y) < 1e-6);
        if (arrastre.i < 0) arrastre.i = i;
      } else {
        q[i] = {x, y};
      }
      dibujar(); pintarLupa(x, y);
    }
    function pintarLupa(x, y){
      // La lupa muestra la zona bajo el dedo ampliada ~2,6 veces respecto a lo que se ve en pantalla
      const ctx = lupaCv.getContext("2d");
      const lado = 120 / (2.6 * disp.k);
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, 240, 240);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(lienzo, x - lado / 2, y - lado / 2, lado, lado, 0, 0, 240, 240);
      ctx.strokeStyle = "#FF3B44"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(120, 96); ctx.lineTo(120, 144); ctx.moveTo(96, 120); ctx.lineTo(144, 120); ctx.stroke();
      const p = aPant({x, y}), r = esc.getBoundingClientRect();
      const izq = p.x > r.width / 2 ? 14 : r.width - 134;
      const arr = p.y < 160 ? r.height - 134 : 14;
      lupa.style.left = izq + "px"; lupa.style.top = arr + "px"; lupa.hidden = false;
    }

    /* Paso 2: resultado con filtros */
    function mostrarResultado(){
      if (vistaRes) vistaRes.remove();
      vistaRes = filtrar(cv, base, filtro);
      vistaRes.className = "img";
      esc.appendChild(vistaRes);
      ajustar();
    }
    async function irPaso2(){
      setCarga("Enderezando…"); await new Promise(r => setTimeout(r, 30));
      try { base = cv ? enderezar(cv, lienzo, q) : recorteSimple(lienzo, q); }
      catch(e){ console.error(e); base = recorteSimple(lienzo, q); }
      paso = 2; filtro = "mejorado";
      capa.querySelectorAll("[data-f]").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === filtro));
      lienzo.style.display = "none"; svg.style.display = "none"; lupa.hidden = true;
      capa.querySelector('[data-paso="1"]').hidden = true; capa.querySelector('[data-paso="2"]').hidden = !cv;
      capa.querySelector('[data-a="cancelar"]').textContent = "Atrás"; bListo.textContent = "Usar imagen"; titulo.textContent = "Revisa cómo quedó";
      if (!cv) filtro = "original";
      try { mostrarResultado(); } catch(e){ console.error(e); filtro = "original"; mostrarResultado(); }
      setEstado(cv ? "Elige cómo se ve mejor y toca «Usar imagen»." : "", "");
      setCarga(null);
    }
    function volverPaso1(){
      paso = 1; if (vistaRes){ vistaRes.remove(); vistaRes = null; }
      lienzo.style.display = ""; svg.style.display = "";
      capa.querySelector('[data-paso="1"]').hidden = false; capa.querySelector('[data-paso="2"]').hidden = true;
      capa.querySelector('[data-a="cancelar"]').textContent = "Cancelar"; bListo.textContent = "Siguiente"; titulo.textContent = "Recortar documento";
      setEstado("Ajusta las esquinas y toca «Siguiente».");
      ajustar();
    }
    async function terminar(){
      setCarga("Preparando imagen en alta calidad…"); await new Promise(r => setTimeout(r, 30));
      const final = vistaRes;
      const blob = await new Promise(res => final.toBlob(res, "image/jpeg", CALIDAD));
      if (!blob){ setCarga(null); setEstado("No se pudo generar la imagen. Inténtalo de nuevo.", "av"); return; }
      cerrar({blob, ancho: final.width, alto: final.height, filtro});
    }

    capa.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      const a = b.dataset.a;
      if (a === "cancelar"){ if (paso === 2) volverPaso1(); else cerrar(null); }
      else if (a === "listo"){ if (paso === 1) irPaso2(); else terminar(); }
      else if (a === "detectar") autoDetectar();
      else if (a === "todo"){ q = cuadroTodo(0); dibujar(); setEstado("Se usará toda la imagen."); }
      else if (a === "girar"){
        const nuevo = girarLienzo(lienzo, 1); nuevo.className = "img";
        lienzo.replaceWith(nuevo); lienzo = nuevo;
        // (x, y) -> (H - y, x) al girar en sentido horario; se reordenan las esquinas
        const H = nuevo.width;
        q = ordenar(q.map(p => ({x: H - p.y, y: p.x})));
        ajustar();
      }
      else if (a === "girar2"){
        base = girarLienzo(base, 1); mostrarResultado();
      }
      else if (b.dataset.m){
        modo = b.dataset.m; capa.querySelectorAll("[data-m]").forEach(x => x.setAttribute("aria-pressed", x === b));
        if (modo === "rect"){ aRect(); dibujar(); setEstado("Rectángulo: ideal para capturas de pantalla."); }
        else setEstado("4 esquinas: endereza fotos tomadas de costado.");
      }
      else if (b.dataset.f){
        filtro = b.dataset.f; capa.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", x === b));
        setCarga("Aplicando filtro…"); await new Promise(r => setTimeout(r, 30));
        try { mostrarResultado(); } catch(err){ console.error(err); }
        setCarga(null);
      }
    });
    document.addEventListener("keydown", function k(e){ if (cerrado){ document.removeEventListener("keydown", k); return; } if (e.key === "Escape"){ if (paso === 2) volverPaso1(); else cerrar(null); } });

    (async () => {
      try {
        lienzo = await aLienzo(archivo);
      } catch(e){ setCarga("No se pudo abrir la imagen.<br><br>" + (e.message || "")); return; }
      lienzo.className = "img";
      esc.insertBefore(lienzo, carga); esc.insertBefore(svg, carga); esc.appendChild(lupa);
      q = cuadroTodo(0.06); ajustar(); window.addEventListener("resize", ajustar);
      const primera = !(window.cv && window.cv.Mat);
      setCarga(primera ? "Preparando el escáner…<br><small>La primera vez demora unos segundos; después abre al instante.</small>" : "Buscando el documento…");
      try { cv = (await cargarCv()).cv; }
      catch(e){ console.error(e); cv = null; }
      setCarga(null);
      bListo.disabled = false;
      if (opciones.auto !== false) await autoDetectar();
      else { q = cuadroTodo(0); dibujar(); setEstado(cv ? "Ajusta las esquinas o toca «Detectar»." : "Sin conexión al escáner: solo se puede recortar en rectángulo.", cv ? "" : "av"); }
      if (!cv){ modo = "rect"; aRect(); dibujar(); capa.querySelector('[data-m="libre"]').disabled = true; capa.querySelector('[data-a="detectar"]').disabled = true;
        capa.querySelectorAll("[data-m]").forEach(x => x.setAttribute("aria-pressed", x.dataset.m === "rect")); }
    })();
  });
}

/* ---------- Visor a pantalla completa ---------- */
// lista: [{src, titulo}] ; acciones: [{texto, clase, fn(indice)}]
function ver(lista, indice, opciones){
  opciones = opciones || {};
  ponerCss();
  let i = Math.max(0, Math.min(lista.length - 1, indice || 0));
  const capa = el("div", {class: "esc-capa", role: "dialog", "aria-label": "Ver imagen"});
  capa.innerHTML = `
    <div class="esc-barra"><button class="esc-b" data-a="cerrar" type="button">✕ Cerrar</button><div class="t"></div><span style="width:78px"></span></div>
    <div class="esc-esc"><img class="img" alt=""><button class="esc-nav izq" data-a="ant" type="button" aria-label="Anterior">‹</button><button class="esc-nav der" data-a="sig" type="button" aria-label="Siguiente">›</button><div class="esc-ayuda">Pellizca o toca 2 veces para acercar</div></div>
    <div class="esc-pie"><div class="esc-fila"></div></div>`;
  document.body.appendChild(capa);
  const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
  const esc = capa.querySelector(".esc-esc"), img = esc.querySelector("img"), fila = capa.querySelector(".esc-fila");
  fila.innerHTML = (opciones.acciones || []).map((a, n) => `<button class="esc-b ${a.clase || ""}" data-n="${n}" type="button">${a.texto}</button>`).join("");
  let base = {k: 1, ox: 0, oy: 0}, z = {s: 1, x: 0, y: 0};
  const ayuda = capa.querySelector(".esc-ayuda"); setTimeout(() => { ayuda.style.transition = "opacity .5s"; ayuda.style.opacity = "0"; }, 2500);

  function cerrar(){ capa.remove(); document.body.style.overflow = prevOverflow; window.removeEventListener("resize", encajar); document.removeEventListener("keydown", tecla); if (opciones.alCerrar) opciones.alCerrar(); }
  function aplicar(){
    img.style.transform = `translate(${base.ox + z.x}px,${base.oy + z.y}px) scale(${base.k * z.s})`;
  }
  function limitar(){
    const r = esc.getBoundingClientRect();
    const w = img.naturalWidth * base.k * z.s, h = img.naturalHeight * base.k * z.s;
    // Que la imagen no se salga de la pantalla más de lo necesario
    const minX = Math.min(0, r.width - w) - base.ox, maxX = Math.max(0, r.width - w) - base.ox;
    const minY = Math.min(0, r.height - h) - base.oy, maxY = Math.max(0, r.height - h) - base.oy;
    if (w <= r.width) z.x = (r.width - w) / 2 - base.ox; else z.x = Math.max(minX, Math.min(maxX, z.x));
    if (h <= r.height) z.y = (r.height - h) / 2 - base.oy; else z.y = Math.max(minY, Math.min(maxY, z.y));
  }
  function encajar(){
    if (!img.naturalWidth) return;
    const r = esc.getBoundingClientRect();
    const k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
    base = {k, ox: (r.width - img.naturalWidth * k) / 2, oy: (r.height - img.naturalHeight * k) / 2};
    z = {s: 1, x: 0, y: 0}; aplicar();
  }
  function zoomEn(px, py, ns){
    ns = Math.max(1, Math.min(8, ns));
    // mantener fijo el punto (px, py) de la pantalla
    const f = ns / z.s;
    z.x = px - base.ox - (px - base.ox - z.x) * f;
    z.y = py - base.oy - (py - base.oy - z.y) * f;
    z.s = ns; limitar(); aplicar();
  }
  function mostrar(){
    const it = lista[i];
    capa.querySelector(".t").textContent = (it.titulo || "") + (lista.length > 1 ? ` ${i + 1} de ${lista.length}` : "");
    capa.querySelector('[data-a="ant"]').hidden = lista.length < 2 || i === 0;
    capa.querySelector('[data-a="sig"]').hidden = lista.length < 2 || i === lista.length - 1;
    img.onload = encajar; img.src = it.src;
    if (img.complete && img.naturalWidth) encajar();
  }
  // Gestos: pellizcar, arrastrar, doble toque, deslizar para cambiar o cerrar
  const ptrs = new Map(); let gesto = null, ultimoToque = 0;
  esc.addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return;
    esc.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    const r = esc.getBoundingClientRect();
    if (ptrs.size === 2){
      const [a, b] = [...ptrs.values()];
      gesto = {tipo: "pinza", d0: Math.hypot(a.x - b.x, a.y - b.y), s0: z.s, cx: (a.x + b.x) / 2 - r.left, cy: (a.y + b.y) / 2 - r.top, x0: z.x, y0: z.y};
    } else if (ptrs.size === 1){
      const ahora = Date.now();
      if (ahora - ultimoToque < 300){ zoomEn(e.clientX - r.left, e.clientY - r.top, z.s > 1.05 ? 1 : 2.5); ultimoToque = 0; gesto = null; return; }
      ultimoToque = ahora;
      gesto = {tipo: "mover", sx: e.clientX, sy: e.clientY, x0: z.x, y0: z.y, t: ahora};
    }
  });
  esc.addEventListener("pointermove", e => {
    if (!ptrs.has(e.pointerId) || !gesto) return;
    ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    const r = esc.getBoundingClientRect();
    if (gesto.tipo === "pinza" && ptrs.size >= 2){
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
      const ns = Math.max(1, Math.min(8, gesto.s0 * d / gesto.d0)), f = ns / gesto.s0;
      z.s = ns;
      z.x = cx - base.ox - (gesto.cx - base.ox - gesto.x0) * f;
      z.y = cy - base.oy - (gesto.cy - base.oy - gesto.y0) * f;
      limitar(); aplicar();
    } else if (gesto.tipo === "mover"){
      const dx = e.clientX - gesto.sx, dy = e.clientY - gesto.sy;
      if (z.s > 1.02){ z.x = gesto.x0 + dx; z.y = gesto.y0 + dy; limitar(); aplicar(); }
      else { img.style.transform = `translate(${base.ox + dx}px,${base.oy + Math.max(0, dy)}px) scale(${base.k})`; img.style.opacity = String(1 - Math.min(0.6, Math.max(0, dy) / 400)); }
    }
  });
  const fin = e => {
    if (!ptrs.has(e.pointerId)) return;
    const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
    if (gesto && gesto.tipo === "mover" && z.s <= 1.02){
      const dx = p.x - gesto.sx, dy = p.y - gesto.sy;
      img.style.opacity = "1";
      if (dy > 110 && Math.abs(dy) > Math.abs(dx)){ cerrar(); return; }
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)){
        if (dx < 0 && i < lista.length - 1){ i++; mostrar(); gesto = null; return; }
        if (dx > 0 && i > 0){ i--; mostrar(); gesto = null; return; }
      }
      aplicar();
    }
    if (ptrs.size === 1 && gesto && gesto.tipo === "pinza"){ const q = [...ptrs.values()][0]; gesto = {tipo: "mover", sx: q.x, sy: q.y, x0: z.x, y0: z.y}; }
    else if (!ptrs.size) gesto = null;
  };
  esc.addEventListener("pointerup", fin); esc.addEventListener("pointercancel", fin);
  esc.addEventListener("wheel", e => { e.preventDefault(); const r = esc.getBoundingClientRect(); zoomEn(e.clientX - r.left, e.clientY - r.top, z.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, {passive: false});
  function tecla(e){ if (e.key === "Escape") cerrar(); else if (e.key === "ArrowLeft" && i > 0){ i--; mostrar(); } else if (e.key === "ArrowRight" && i < lista.length - 1){ i++; mostrar(); } }
  document.addEventListener("keydown", tecla);
  window.addEventListener("resize", encajar);
  capa.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.a === "cerrar") cerrar();
    else if (b.dataset.a === "ant" && i > 0){ i--; mostrar(); }
    else if (b.dataset.a === "sig" && i < lista.length - 1){ i++; mostrar(); }
    else if (b.dataset.n != null){ const a = opciones.acciones[Number(b.dataset.n)]; const n = i; if (a.cierra !== false) cerrar(); a.fn(n); }
  });
  mostrar();
  return {cerrar};
}

window.MMEscaner = {editar, ver, precargar: () => cargarCv().catch(() => {})};
})();
