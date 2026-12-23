/* Barras de avance de "Mi puesto" y del Tablero.
   Cada indicador trae: titulo, unidad, valor, min, meta, sup, nivel y, si se mide por mes, ritmo
   (lo que se debería llevar hoy para llegar a la meta). */
(function(){
  var css = [
    ".av{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;gap:8px}",
    ".av-top{display:flex;justify-content:space-between;align-items:baseline;gap:10px}",
    ".av-t{font-weight:600;font-size:14px}",
    ".av-v{font-family:var(--f-display);font-size:30px;line-height:1;white-space:nowrap}",
    ".av-v small{font-size:15px;color:var(--muted);margin-left:3px}",
    ".av-bar{position:relative;height:14px;border-radius:7px;background:var(--soft);border:1px solid var(--line);margin:12px 0 2px}",
    ".av-ley{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--muted)}.av-ley b{color:var(--fg);font-weight:600}",
    ".av-fill{position:absolute;left:0;top:0;bottom:0;border-radius:7px;transition:width .6s ease}",
    ".av-mk{position:absolute;top:-5px;bottom:-5px;width:2px;background:var(--fg);opacity:.55}",
    ".av-mk span{position:absolute;top:21px;left:50%;transform:translateX(-50%);font-size:10.5px;color:var(--muted);white-space:nowrap}",
    ".av-rt{position:absolute;top:-9px;width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid #1F4FA8;transform:translateX(-6px)}",
    ".av-n{font-size:12.5px;color:var(--muted);line-height:1.45}",
    ".av-n b{color:var(--fg)}",
    ".av.bajo .av-fill{background:#D64545}.av.minimo .av-fill{background:#E3A21A}.av.meta .av-fill{background:#2E9E5B}.av.superior .av-fill{background:linear-gradient(90deg,#C99A1E,#F2C94C)}",
    ".av-chip{display:inline-block;font-size:11px;font-weight:700;border-radius:6px;padding:2px 7px}",
    ".av.bajo .av-chip{background:var(--bad-bg);color:var(--bad)}.av.minimo .av-chip{background:var(--warn-bg);color:var(--warn)}",
    ".av.meta .av-chip{background:var(--good-bg);color:var(--good)}.av.superior .av-chip{background:#FFF3C4;color:#7A5A00}",
    ".av.sin .av-chip{background:var(--soft);color:var(--muted)}",
    ".bono{border-radius:12px;padding:14px;background:linear-gradient(135deg,#1C2127,#2B3138);color:#fff;display:flex;justify-content:space-between;align-items:center;gap:12px}",
    ".bono b{font-family:var(--f-display);font-size:34px;line-height:1;color:#F6C453;white-space:nowrap}",
    ".bono p{margin:4px 0 0;font-size:12.5px;opacity:.85}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var NIVEL = { bajo: "Bajo el mínimo", minimo: "Sobre el mínimo", meta: "En la meta", superior: "Meta superior", "sin datos": "Sin datos aún" };
  function num(v, u){
    if (v == null) return "—";
    if (u === "S/") return "S/ " + Math.round(v).toLocaleString("es-PE");
    return String(Math.round(v * 10) / 10);
  }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  /* Para los colaboradores, las metas en soles se muestran como % de la meta (sin montos). */
  function enPorcentaje(i){
    if (i.unidad !== "S/" || !i.meta) return i;
    var c = function(v){ return v == null ? null : Math.round(100 * v / i.meta); };
    return Object.assign({}, i, { unidad: "% meta", valor: c(i.valor), min: c(i.min), meta: 100, sup: c(i.sup), ritmo: i.ritmo == null ? null : c(i.ritmo) });
  }
  function barra(i, k, a, opt){
    if (opt && opt.pct) i = enPorcentaje(i);
    var pm = i.unidad === "% meta";
    var pct = i.unidad === "%";
    var max = pct ? 100 : i.inv ? Math.max(i.min * 1.4, i.valor || 0, 1) : Math.max(i.sup * 1.12, i.valor || 0, 1);
    var pos = function(v){ return Math.max(0, Math.min(100, 100 * v / max)); };
    var cls = i.nivel === "sin datos" ? "sin" : i.nivel;
    var unidad = pct || pm ? "%" : i.unidad === "S/" ? "" : " " + i.unidad;
    var marcas = [["Mín.", i.min], ["Meta", i.meta], ["Sup.", i.sup]].filter(function(m, k, a){ return !(pct && k === 2 && m[1] >= 100 && a[1][1] >= 100); })
      .map(function(m){ return '<i class="av-mk" style="left:' + pos(m[1]) + '%"></i>'; }).join("");
    var f = function(v){ return i.unidad === "S/" ? "S/ " + Math.round(v / 1000) + "k" : v + (pct || pm ? "%" : ""); };
    var leyenda = i.inv
      ? '<div class="av-ley"><span>Menos es mejor ·</span><span>Aceptable <b>hasta ' + f(i.min) + '</b></span><span>Meta <b>hasta ' + f(i.meta) + '</b></span><span>Superior <b>hasta ' + f(i.sup) + "</b></span></div>"
      : '<div class="av-ley"><span>Mínimo <b>' + f(i.min) + '</b></span><span>Meta <b>' + f(i.meta) + '</b></span><span>Superior <b>' + f(i.sup) + "</b></span></div>";
    var ritmo = i.ritmo != null ? '<i class="av-rt" style="left:' + pos(i.ritmo) + '%" title="Ritmo para la meta"></i>' : "";
    var nota = [];
    if (i.ritmo != null && i.valor != null){
      var dif = i.valor - i.ritmo;
      nota.push(dif >= 0 ? "Vas <b>adelantado</b> al ritmo de la meta (hoy deberías llevar " + num(i.ritmo, i.unidad) + unidad + ")."
        : "Para ir a ritmo de la meta hoy deberías llevar <b>" + num(i.ritmo, i.unidad) + unidad + "</b>; te faltan " + num(-dif, i.unidad) + unidad + ".");
      if (i.valor < i.meta) nota.push("Para la meta del mes faltan <b>" + num(i.meta - i.valor, i.unidad) + unidad + "</b>.");
    }
    if (i.detalle) nota.push("Cumplidas: " + esc(i.detalle) + ".");
    return '<div class="av ' + cls + '"><div class="av-top"><span class="av-t">' + esc(i.titulo) + ' <span class="av-chip">' + NIVEL[i.nivel] + '</span></span>' +
      '<span class="av-v">' + num(i.valor, i.unidad) + (i.valor != null && unidad ? "<small>" + unidad.trim() + "</small>" : "") + "</span></div>" +
      '<div class="av-bar"><div class="av-fill" style="width:' + (i.valor == null ? 0 : pos(i.valor)) + '%"></div>' + marcas + ritmo + "</div>" + leyenda +
      (nota.length ? '<div class="av-n">' + nota.join(" ") + "</div>" : "") + "</div>";
  }
  function bono(b){
    if (!b) return "";
    var txt = b.monto ? "Si mantienes este ritmo hasta fin de mes." : b.posible ? esc(b.nota) : "Llega a la meta del mes para ganar S/ 100 (S/ 200 en la meta superior).";
    return '<div class="bono"><div>Bono estimado del mes<p>' + txt + "</p></div><b>S/ " + (b.monto || 0) + "</b></div>";
  }
  window.MMAvance = { barra: barra, bono: bono, num: num };
})();
