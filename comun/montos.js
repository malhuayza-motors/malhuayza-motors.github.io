/* Montos con formato mientras se escribe: 15000.5 -> 15,000.5
   - La coma de miles la pone el sistema; el punto es el único decimal (máx. 2).
   - Se activa en los cuadros con el atributo data-monto. Con data-monto="suma" acepta sumas: 1,500+250.
   - MMMonto.limpio(valor) devuelve el valor sin comas (lo que se guarda en los Sheets).
   - MMMonto.poner(cuadro, valor) llena un cuadro desde el código, ya con formato. */
(function(){
  function parte(p){
    const i = p.indexOf(".");
    let ent = i < 0 ? p : p.slice(0, i);
    const dec = i < 0 ? null : p.slice(i + 1).replace(/\./g, "").slice(0, 2);
    ent = ent.replace(/^0+(?=\d)/, "");
    if (ent === "" && dec !== null) ent = "0";
    ent = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return dec === null ? ent : ent + "." + dec;
  }
  function formatear(v, suma){
    const s = String(v == null ? "" : v).replace(suma ? /[^\d.+]/g : /[^\d.]/g, "");
    return suma ? s.replace(/\++/g, "+").split("+").map(parte).join("+") : parte(s);
  }
  // Texto pegado (ej. "S/ 1.500,00" o "1,500.00"): se interpreta antes de dar formato.
  function normalizarPegado(t, suma){
    t = String(t).replace(/s\s*\/\s*\.?/gi, "").replace(/\s/g, "");
    return t.split("+").map(p => {
      const c = p.lastIndexOf(","), d = p.lastIndexOf(".");
      if (c > -1 && d > -1) return c > d ? p.replace(/\./g, "").replace(",", ".") : p.replace(/,/g, "");
      if (c > -1){ const g = p.split(","); return (g.length > 2 || g[g.length - 1].length === 3) ? g.join("") : g.join("."); }
      return p;
    }).join(suma ? "+" : "");
  }
  const cuenta = s => (s.match(/[\d.+]/g) || []).length;
  // Ubica el cursor dejando a su derecha la misma cantidad de dígitos que antes (las comas no cuentan).
  function posicion(v, n){
    if (n <= 0) return v.length;
    let k = 0;
    for (let i = v.length - 1; i >= 0; i--){ if (/[\d.+]/.test(v[i]) && ++k === n) return i; }
    return 0;
  }
  function aplicarFormato(el){
    const suma = el.dataset.monto === "suma", v = el.value, nuevo = formatear(v, suma);
    if (nuevo === v) return;
    const enFoco = document.activeElement === el, pos = el.selectionStart == null ? v.length : el.selectionStart;
    const n = cuenta(v.slice(pos));
    el.value = nuevo;
    if (enFoco){ const p = posicion(nuevo, n); try { el.setSelectionRange(p, p); } catch(e){} }
  }
  function activar(el){
    if (el._mmMonto) return;
    el._mmMonto = true;
    if (el.type === "number") el.type = "text";
    el.setAttribute("inputmode", "decimal");
    el.setAttribute("autocomplete", "off");
    // En captura, para que el formato quede antes de que la herramienta lea el valor.
    el.addEventListener("input", () => aplicarFormato(el), true);
    el.addEventListener("paste", e => {
      const t = (e.clipboardData || window.clipboardData);
      if (!t) return;
      e.preventDefault();
      const txt = normalizarPegado(t.getData("text"), el.dataset.monto === "suma");
      const a = el.selectionStart, b = el.selectionEnd;
      el.value = el.value.slice(0, a) + txt + el.value.slice(b);
      const p = a + txt.length;
      try { el.setSelectionRange(p, p); } catch(err){}
      el.dispatchEvent(new Event("input", {bubbles: true}));
    });
    aplicarFormato(el);
  }
  function activarTodos(raiz){ (raiz || document).querySelectorAll("input[data-monto]").forEach(activar); }

  window.MMMonto = {
    formatear: (v, suma) => formatear(v, suma),
    limpio: v => String(v == null ? "" : v).replace(/,/g, ""),
    poner: (el, v) => { el.value = formatear(v, el.dataset.monto === "suma"); },
    activar: activar,
    activarTodos: activarTodos
  };
  activarTodos();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => activarTodos());
})();
