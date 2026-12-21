/* Decoración de Navidad de las herramientas de Malhuayza Motors.
   Se carga desde comun/menu.js en todas las páginas y se activa sola del 1 de diciembre al 6 de enero
   (hora de Lima). Fuera de esas fechas no hace nada. Para verla en otra fecha: agrega ?navidad=1 al link.

   Qué agrega: estrella de Belén junto al logo, luces y estrellas en el encabezado, versículo del día,
   banner del Nacimiento con cuenta regresiva en la portada, saludo personal, destellos que caen y
   una pequeña celebración cuando algo se guarda bien. Nada de esto sale al imprimir.
   Versículos: Reina-Valera 1960, escogidos porque muestran que la Navidad es por Cristo.
   Comprobantes y Rótulo de envío usan window.MM_NAVIDAD para poner el diseño navideño en el documento. */
(function(){
  "use strict";

  /* ---------- ¿Toca decorar? ---------- */
  function hoyLima(){
    var p = new Intl.DateTimeFormat("en-CA", {timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit"}).format(new Date()).split("-");
    return {y: +p[0], m: +p[1], d: +p[2]};
  }
  var H = hoyLima();
  var forzar = /[?&]navidad=1\b/.test(location.search);
  var temporada = H.m === 12 || (H.m === 1 && H.d <= 6);
  if (!temporada && !forzar) return;

  /* ---------- Preferencia de animaciones ---------- */
  var CLAVE = "mm-nv-anim";
  var reducir = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function leerPref(){ try { return localStorage.getItem(CLAVE); } catch(e){ return null; } }
  function guardarPref(v){ try { localStorage.setItem(CLAVE, v); } catch(e){} }
  var animar = leerPref() ? leerPref() === "on" : !reducir;

  /* ---------- Versículos (RV 1909) ---------- */
  var VERSOS = [
    ["Que os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor.", "Lucas 2:11"],
    ["Porque un niño nos es nacido, hijo nos es dado, y el principado sobre su hombro; y se llamará su nombre Admirable, Consejero, Dios Fuerte, Padre Eterno, Príncipe de Paz.", "Isaías 9:6"],
    ["Y dará a luz un hijo, y llamarás su nombre JESÚS, porque él salvará a su pueblo de sus pecados.", "Mateo 1:21"],
    ["He aquí, una virgen concebirá y dará a luz un hijo, y llamarás su nombre Emanuel, que traducido es: Dios con nosotros.", "Mateo 1:23"],
    ["Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.", "Juan 3:16"],
    ["Palabra fiel y digna de ser recibida por todos: que Cristo Jesús vino al mundo para salvar a los pecadores.", "1 Timoteo 1:15"]
  ];
  var nDia = Math.floor(Date.UTC(H.y, H.m - 1, H.d) / 864e5);
  var versoHoy = VERSOS[nDia % VERSOS.length];

  /* ---------- Mensaje según la fecha ---------- */
  function mensajeFecha(){
    if (H.m === 12 && H.d < 24){ var f = 25 - H.d; return {grande: f + " días", chico: "faltan para Navidad"}; }
    if (H.m === 12 && H.d === 24) return {grande: "¡Mañana!", chico: "es Navidad · Nochebuena"};
    if (H.m === 12 && H.d === 25) return {grande: "¡Hoy!", chico: "celebramos el nacimiento de Jesús"};
    if (H.m === 12) return {grande: "¡Feliz Navidad!", chico: "Cristo nació, ¡Aleluya!"};
    return {grande: "¡Feliz " + H.y + "!", chico: "Un año bendecido para todos"};
  }

  /* ---------- Para documentos (Comprobantes, Rótulo): diseño navideño que sí se imprime ---------- */
  var docSvg = function(w, h, body){ return "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>'); };
  var lucesDoc = function(w){
    var col = ["#E3141D", "#E0A21B", "#2E9E5B", "#2F7FD8"], b = '<path d="M0 4 Q ' + (w / 2) + ' 9 ' + w + ' 4" stroke="#3A3F45" stroke-width="1.2" fill="none"/>', n = Math.floor(w / 22);
    for (var i = 0; i < n; i++){ var x = 11 + i * 22, y = 4 + 5 * (1 - Math.pow((x - w / 2) / (w / 2), 2)); b += '<rect x="' + (x - 1.6) + '" y="' + (y - 1) + '" width="3.2" height="2.4" fill="#3A3F45"/><ellipse cx="' + x + '" cy="' + (y + 4.6) + '" rx="3.3" ry="4.3" fill="' + col[i % 4] + '"/>'; }
    return docSvg(w, 18, b);
  };
  var estrellaDoc = docSvg(24, 24, '<path d="M12 0c.6 5.7 1.6 9.3 3.2 10.8C16.7 12.4 20 12 24 12c-4 0-7.3-.4-8.8 1.2C13.6 14.7 12.6 18.3 12 24c-.6-5.7-1.6-9.3-3.2-10.8C7.3 11.6 4 12 0 12c4 0 7.3.4 8.8-1.2C10.4 9.3 11.4 5.7 12 0z" fill="#E0A21B"/>');
  var belenDoc = docSvg(120, 90, '<path d="M60 4c.5 5 1.4 8 2.8 9.4C64.2 14.8 67 14.6 71 15c-4 .4-6.8.2-8.2 1.6C61.4 18 60.5 21 60 26c-.5-5-1.4-8-2.8-9.4C55.8 15.2 53 15.4 49 15c4-.4 6.8-.2 8.2-1.6C58.6 12 59.5 9 60 4z" fill="#E0A21B"/>' +
    '<g fill="#1C2127"><path d="M26 44 L60 26 L94 44 L90 47 L60 31 L30 47 Z"/><rect x="34" y="44" width="4" height="40"/><rect x="82" y="44" width="4" height="40"/><rect x="28" y="84" width="64" height="4"/>' +
    '<circle cx="46" cy="58" r="4"/><path d="M43 63 C39 66 38 74 39 84 L54 84 C54 77 52 72 50 69 C52 66 51 63 49 63 Z"/>' +
    '<circle cx="75" cy="53" r="4.2"/><path d="M71 59 C69 64 68 74 68 84 L81 84 C81 74 80 64 79 59 Z"/>' +
    '<path d="M53 75 L67 75 L65 81 L55 81 Z"/></g><ellipse cx="60" cy="74" rx="6" ry="2.4" fill="#E0A21B"/>');
  var docClave = function(k){ return "mm-nv-doc-" + k; };
  window.MM_NAVIDAD = {
    activo: true, anio: H.y, versos: VERSOS, versoHoy: versoHoy,
    versoDoc: VERSOS[0],
    img: {luces: lucesDoc, estrella: estrellaDoc, belen: belenDoc},
    doc: function(k){ try { return localStorage.getItem(docClave(k)) !== "off"; } catch(e){ return true; } },
    setDoc: function(k, v){ try { localStorage.setItem(docClave(k), v ? "on" : "off"); } catch(e){} }
  };
  try { document.dispatchEvent(new Event("mm-navidad")); } catch(e){}

  var esc = function(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };
  var ESTRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c.6 5.7 1.6 9.3 3.2 10.8C16.7 12.4 20 12 24 12c-4 0-7.3-.4-8.8 1.2C13.6 14.7 12.6 18.3 12 24c-.6-5.7-1.6-9.3-3.2-10.8C7.3 11.6 4 12 0 12c4 0 7.3.4 8.8-1.2C10.4 9.3 11.4 5.7 12 0z" fill="currentColor"/></svg>';

  /* ---------- Estilos ---------- */
  var css = [
    ":root{--nv-oro:#F6C453;--nv-oro2:#FFE7A3;--nv-noche:#0B1633;--nv-noche2:#1A2B5C}",
    /* Estrella de Belén junto al logo */
    ".nv-logo{position:relative;display:inline-block;line-height:0}",
    ".nv-estrella{position:absolute;color:var(--nv-oro);filter:drop-shadow(0 0 6px rgba(255,214,107,.95)) drop-shadow(0 0 14px rgba(255,214,107,.6));pointer-events:none;z-index:2}",
    ".nv-estrella svg{width:100%;height:100%;display:block}",
    ".mm-logo .nv-estrella{width:22px;height:22px;top:-8px;right:-14px}",
    ".hero .nv-estrella{width:38px;height:38px;top:-18px;right:-10px}",
    ".hero{overflow:hidden}",
    ".mm-box .nv-estrella{width:20px;height:20px;top:-6px;right:-14px}",
    "html.nv-anim .nv-estrella{animation:nvLatido 2.6s ease-in-out infinite}",
    "@keyframes nvLatido{0%,100%{transform:scale(1) rotate(0deg);opacity:1}50%{transform:scale(1.25) rotate(12deg);opacity:.85}}",
    /* Estrellas que titilan en los encabezados */
    ".nv-cielo{position:absolute;inset:0;overflow:hidden;pointer-events:none}",
    ".nv-cielo i{position:absolute;width:3px;height:3px;border-radius:50%;background:#FFF6D8;box-shadow:0 0 6px 1px rgba(255,236,170,.8);opacity:.8}",
    ".nv-cielo i.g{width:5px;height:5px}",
    "html.nv-anim .nv-cielo i{animation:nvTitila 3s ease-in-out infinite}",
    "@keyframes nvTitila{0%,100%{opacity:.15;transform:scale(.6)}50%{opacity:1;transform:scale(1.15)}}",
    /* Luces navideñas bajo el encabezado */
    ".nv-luces{position:absolute;left:0;right:0;bottom:-9px;height:22px;display:flex;justify-content:space-around;pointer-events:none;z-index:3;overflow:hidden}",
    ".nv-luces::before{content:'';position:absolute;left:0;right:0;top:2px;height:2px;background:rgba(40,46,52,.85);border-radius:2px}",
    ".nv-luces b{position:relative;width:9px;height:13px;margin-top:4px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;background:var(--c);box-shadow:0 0 8px 2px var(--c)}",
    ".nv-luces b::before{content:'';position:absolute;left:2px;top:-3px;width:5px;height:4px;border-radius:1px;background:#3A4048}",
    "html.nv-anim .nv-luces b{animation:nvLuz 1.8s ease-in-out infinite}",
    ".hero .nv-luces{top:-2px;bottom:auto}",
    "@keyframes nvLuz{0%,100%{opacity:1;filter:brightness(1.15)}50%{opacity:.35;box-shadow:0 0 2px 0 var(--c);filter:brightness(.7)}}",
    ".mm-head{overflow:visible;z-index:5}",
    /* Franja del versículo en cada herramienta */
    ".nv-franja{position:relative;background:linear-gradient(90deg,var(--nv-noche) 0%,var(--nv-noche2) 50%,var(--nv-noche) 100%);color:var(--nv-oro2);font-family:'IBM Plex Sans','Segoe UI',Roboto,Arial,sans-serif;text-align:center;padding:16px 16px 11px;font-size:14px;line-height:1.4;border-bottom:1px solid rgba(246,196,83,.35)}",
    ".nv-franja q{font-style:italic;quotes:'“' '”'}",
    ".nv-franja b{color:var(--nv-oro);font-weight:700;white-space:nowrap;margin-left:6px}",
    ".nv-franja .nv-mini{display:inline-block;width:13px;height:13px;color:var(--nv-oro);vertical-align:-1px;margin-right:7px}",
    ".nv-franja .nv-mini svg{width:100%;height:100%}",
    /* Versículo grande en la portada */
    ".nv-verso{margin:6px 0 0;max-width:40ch;font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-style:italic;font-weight:600;font-size:clamp(21px,2.6vw,27px);line-height:1.18;color:var(--nv-oro2);text-shadow:0 2px 12px rgba(0,0,0,.6)}",
    ".nv-verso::before{content:'“';color:var(--nv-oro);font-size:1.5em;line-height:0;vertical-align:-.28em;margin-right:3px}",
    ".nv-verso span{display:block;margin-top:6px;font-style:normal;font-weight:700;font-size:.62em;letter-spacing:.14em;text-transform:uppercase;color:var(--nv-oro)}",
    ".hero-in{padding-bottom:132px}",
    /* Banner del Nacimiento en la portada */
    ".nv-banner{max-width:1180px;margin:34px auto 0;padding:0 20px}",
    ".nv-card{position:relative;overflow:hidden;border-radius:16px;background:radial-gradient(ellipse at 75% 0%,#2C3F7A 0%,var(--nv-noche2) 35%,var(--nv-noche) 80%);color:#fff;display:grid;grid-template-columns:1.05fr 1fr;min-height:300px;box-shadow:0 14px 34px rgba(10,14,30,.28)}",
    ".nv-txt{position:relative;z-index:1;padding:28px 28px 26px;display:flex;flex-direction:column;gap:12px;justify-content:center}",
    ".nv-kick{font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-weight:600;letter-spacing:.2em;text-transform:uppercase;font-size:14px;color:var(--nv-oro);margin:0}",
    ".nv-saludo{font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-weight:800;font-style:italic;text-transform:uppercase;font-size:clamp(30px,4.2vw,46px);line-height:.95;margin:0}",
    ".nv-saludo em{color:var(--nv-oro);font-style:italic}",
    ".nv-cuenta{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}",
    ".nv-cuenta b{font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-size:44px;line-height:1;color:var(--nv-oro2)}",
    ".nv-cuenta span{color:#C9D2EA;font-size:15px}",
    ".nv-rota{min-height:4.4em;font-size:16px;line-height:1.45;color:#E7ECF8;font-style:italic;margin:0;transition:opacity .5s}",
    ".nv-rota b{display:block;font-style:normal;color:var(--nv-oro);font-size:13px;letter-spacing:.08em;margin-top:4px}",
    ".nv-escena{position:relative;min-height:260px}",
    ".nv-escena svg{position:absolute;right:0;bottom:0;width:100%;height:100%}",
    "html.nv-anim .nv-belen{animation:nvBrillo 3.2s ease-in-out infinite;transform-origin:center;transform-box:fill-box}",
    "@keyframes nvBrillo{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.8;transform:scale(1.08)}}",
    "@media (max-width:760px){.nv-card{grid-template-columns:1fr}.nv-escena{min-height:220px;order:-1}.nv-txt{padding:20px 18px 22px}.nv-banner{padding:0 16px}}",
    /* Saludo personal (aviso arriba) */
    ".nv-aviso{position:fixed;left:50%;top:14px;transform:translate(-50%,-140%);z-index:60;background:linear-gradient(90deg,var(--nv-noche),var(--nv-noche2));color:#fff;border:1px solid rgba(246,196,83,.55);border-radius:999px;padding:10px 18px 10px 14px;font:600 14.5px 'IBM Plex Sans','Segoe UI',Roboto,Arial,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);display:flex;align-items:center;gap:9px;transition:transform .5s cubic-bezier(.2,.9,.3,1.2);max-width:calc(100% - 24px)}",
    ".nv-aviso.ver{transform:translate(-50%,0)}",
    ".nv-aviso i{width:18px;height:18px;color:var(--nv-oro);flex:none}",
    ".nv-aviso i svg{width:100%;height:100%}",
    ".nv-aviso em{color:var(--nv-oro);font-style:normal}",
    /* Destellos que caen y celebración */
    ".nv-lienzo{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40}",
    /* Botón para apagar o prender animaciones */
    ".nv-boton{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:45;width:42px;height:42px;border-radius:50%;border:1px solid rgba(246,196,83,.6);background:var(--nv-noche);color:var(--nv-oro);cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 18px rgba(0,0,0,.3);padding:0}",
    ".nv-boton svg{width:20px;height:20px}",
    ".nv-boton[aria-pressed=false]{color:#7C88A8;border-color:#3A466A}",
    ".nv-boton:focus-visible{outline:2px solid var(--nv-oro);outline-offset:2px}",
    /* Pantalla de inicio de sesión */
    "html.mm-bloq body>div.nv-keep,html.mm-bloq body>canvas.nv-keep,html.mm-bloq body>button.nv-keep{display:block!important}",
    "html.mm-bloq body>button.nv-keep{display:grid!important}",
    ".mm-box .nv-login-verso{margin:4px 0 0;padding-top:12px;border-top:1px dashed #E2C77E;font-size:13.5px!important;font-style:italic;color:#6B5313!important;text-align:center}",
    ".nv-login-verso b{display:block;font-style:normal;color:#9A7310;font-size:12px;letter-spacing:.06em;margin-top:3px}",
    ".mm-box .nv-login-tit{color:#B70F17;font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-weight:700;letter-spacing:.14em;text-transform:uppercase;font-size:13px!important}",
    "html.nv-quieto *,html.nv-quieto *::before,html.nv-quieto *::after{animation-play-state:paused!important}html.nv-quieto .nv-lienzo{visibility:hidden}",
    "@media print{.nv-luces,.nv-cielo,.nv-estrella,.nv-franja,.nv-banner,.nv-aviso,.nv-lienzo,.nv-boton{display:none!important}}"
  ].join("\n");
  var st = document.createElement("style"); st.id = "nv-css"; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
  if (animar) document.documentElement.classList.add("nv-anim");

  /* Mientras alguien escribe o tiene un formulario abierto, las animaciones se pausan
     para que el teclado no se ponga lento en celulares (iPhone). */
  function revisarQuieto(){
    var a = document.activeElement, html = document.documentElement;
    var q = !!(document.querySelector("dialog[open]") || (a && a.matches && a.matches("input,textarea,select,[contenteditable]")));
    if (q === html.classList.contains("nv-quieto")) return;
    html.classList.toggle("nv-quieto", q);
    if (!q && window.__nvArranca) window.__nvArranca();
  }
  document.addEventListener("focusin", revisarQuieto);
  document.addEventListener("focusout", function(){ setTimeout(revisarQuieto, 60); });
  document.addEventListener("close", function(){ setTimeout(revisarQuieto, 60); }, true);

  /* ---------- Piezas reutilizables ---------- */
  function cielo(n){
    var c = document.createElement("div"); c.className = "nv-cielo"; c.setAttribute("aria-hidden", "true");
    var h = "";
    for (var i = 0; i < n; i++){
      h += '<i class="' + (Math.random() < .25 ? "g" : "") + '" style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 92).toFixed(1) + '%;animation-delay:' + (Math.random() * 3).toFixed(2) + 's;animation-duration:' + (2.2 + Math.random() * 2.6).toFixed(2) + 's"></i>';
    }
    c.innerHTML = h; return c;
  }
  function luces(){
    var l = document.createElement("div"); l.className = "nv-luces"; l.setAttribute("aria-hidden", "true");
    var col = ["#FF4D57", "#F6C453", "#FFF3CF", "#3FD07A", "#5AB4FF"], h = "";
    for (var i = 0; i < 46; i++) h += '<b style="--c:' + col[i % col.length] + ';animation-delay:' + ((i % 5) * .36).toFixed(2) + 's"></b>';
    l.innerHTML = h; return l;
  }
  function estrellaEn(contenedor){
    if (!contenedor || contenedor.querySelector(".nv-estrella")) return;
    var s = document.createElement("span"); s.className = "nv-estrella"; s.innerHTML = ESTRELLA; contenedor.appendChild(s);
  }
  function envolverLogo(img){
    if (!img || img.parentNode.classList.contains("nv-logo")) return img && img.parentNode;
    var w = document.createElement("span"); w.className = "nv-logo";
    img.parentNode.insertBefore(w, img); w.appendChild(img); return w;
  }
  function nombre(){ var s = window.MM && window.MM.sesion; return s && s.nombre ? String(s.nombre).split(" ")[0] : ""; }

  /* ---------- Escena del Nacimiento (siluetas propias) ---------- */
  var ESCENA = '<svg viewBox="0 0 560 300" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Nacimiento: la estrella de Belén sobre el pesebre con José, María y el niño Jesús">' +
    '<defs><radialGradient id="nvHalo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".95"/><stop offset=".35" stop-color="#F6C453" stop-opacity=".35"/><stop offset="1" stop-color="#F6C453" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="nvNino" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF4CF"/><stop offset="1" stop-color="#F6C453" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="nvRayo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".55"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></linearGradient></defs>' +
    /* rayo de la estrella al pesebre */
    '<path d="M345 52 L300 222 L392 222 Z" fill="url(#nvRayo)"/>' +
    /* estrella de Belén */
    '<g class="nv-belen"><circle cx="345" cy="50" r="46" fill="url(#nvHalo)"/>' +
    '<path d="M345 14c1.6 16 4.4 26 8.8 30.4C358 48.6 368 48 380 50c-12 2-22 1.4-26.2 5.6C349.4 60 346.6 70 345 86c-1.6-16-4.4-26-8.8-30.4C332 51.4 322 52 310 50c12-2 22-1.4 26.2-5.6C340.6 40 343.4 30 345 14z" fill="#FFF1C2"/></g>' +
    /* cerros */
    '<path d="M0 262 C70 236 120 240 180 252 C250 266 300 244 380 248 C450 252 500 236 560 242 L560 300 L0 300 Z" fill="#0F1C42"/>' +
    /* establo */
    '<g fill="#050A1A"><path d="M262 140 L345 92 L428 140 L418 146 L345 104 L272 146 Z"/>' +
    '<rect x="282" y="140" width="9" height="122"/><rect x="399" y="140" width="9" height="122"/>' +
    '<path d="M270 262 L420 262 L420 270 L270 270 Z"/></g>' +
    /* resplandor del niño */
    '<ellipse cx="345" cy="232" rx="58" ry="30" fill="url(#nvNino)" opacity=".9"/>' +
    '<g fill="#050A1A">' +
    /* pesebre con el niño */
    '<path d="M318 236 L372 236 L366 252 L324 252 Z"/><path d="M322 252 L314 266 M368 252 L376 266" stroke="#050A1A" stroke-width="5" stroke-linecap="round"/>' +
    '<ellipse cx="345" cy="232" rx="17" ry="6"/><circle cx="331" cy="229" r="6"/>' +
    /* María arrodillada (izquierda) */
    '<circle cx="300" cy="194" r="10"/><path d="M291 207 C284 210 282 210 284 222 C278 236 274 252 276 266 L322 266 C322 252 316 240 310 232 C314 226 318 220 316 214 C312 206 306 202 300 204 Z"/>' +
    '<path d="M306 214 C314 218 320 224 324 230" stroke="#050A1A" stroke-width="5" stroke-linecap="round" fill="none"/>' +
    /* José de pie con su vara (derecha) */
    '<circle cx="392" cy="173" r="10.5"/><path d="M381 188 C376 192 376 196 378 202 C374 220 372 244 372 266 L408 266 C408 244 406 222 404 202 C408 196 408 192 403 188 Z"/>' +
    '<path d="M414 160 L414 266" stroke="#050A1A" stroke-width="4" stroke-linecap="round"/><path d="M414 160 C414 150 424 150 424 158" stroke="#050A1A" stroke-width="4" fill="none" stroke-linecap="round"/>' +
    '<path d="M402 196 L414 190" stroke="#050A1A" stroke-width="5" stroke-linecap="round"/>' +
    '</g>' +
    /* pastor y ovejas (izquierda) */
    '<g fill="#050A1A"><circle cx="150" cy="198" r="8"/><path d="M143 209 C137 212 136 218 138 228 C136 240 134 252 134 262 L164 262 C164 250 162 238 160 228 C162 218 162 212 157 209 Z"/>' +
    '<path d="M126 176 L126 262" stroke="#050A1A" stroke-width="3.5" stroke-linecap="round"/><path d="M126 176 C126 168 134 168 134 175" stroke="#050A1A" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="200" cy="250" rx="17" ry="11"/><circle cx="216" cy="244" r="6"/><path d="M190 258 L190 266 M208 258 L208 266" stroke="#050A1A" stroke-width="3" stroke-linecap="round"/>' +
    '<ellipse cx="236" cy="256" rx="13" ry="8.5"/><circle cx="248" cy="251" r="5"/>' +
    '<ellipse cx="470" cy="252" rx="15" ry="10"/><circle cx="456" cy="247" r="5.5"/></g>' +
    /* estrellitas fijas */
    '<g fill="#FFF6D8"><circle cx="60" cy="40" r="1.6"/><circle cx="130" cy="90" r="1.2"/><circle cx="210" cy="30" r="1.8"/><circle cx="470" cy="70" r="1.5"/><circle cx="520" cy="30" r="1.2"/><circle cx="250" cy="110" r="1"/><circle cx="500" cy="140" r="1.3"/><circle cx="90" cy="150" r="1"/></g>' +
    '</svg>';

  /* ---------- Montar según la página ---------- */
  function montar(){
    if (!document.body) return;
    var tool = document.body.getAttribute("data-tool");
    var login = document.querySelector(".mm-login");

    // Pantalla de inicio de sesión (la ven también quienes abren el link por primera vez)
    if (login && !login.querySelector(".nv-cielo")){
      login.insertBefore(cielo(40), login.firstChild.nextSibling);
      var box = login.querySelector(".mm-box");
      if (box){
        var img = box.querySelector("img");
        if (img){ var w = envolverLogo(img); w.style.alignSelf = "center"; estrellaEn(w); }
        var t = document.createElement("p"); t.className = "nv-login-tit"; t.textContent = "✦ Feliz Navidad ✦";
        var h2 = box.querySelector("h2"); if (h2) box.insertBefore(t, h2);
        var v = document.createElement("p"); v.className = "nv-login-verso";
        v.innerHTML = "“" + esc(versoHoy[0]) + "”<b>" + esc(versoHoy[1]) + "</b>";
        box.appendChild(v);
      }
    }

    // Portada
    var hero = document.querySelector("header.hero");
    if (hero && !hero.querySelector(".nv-cielo")){
      hero.insertBefore(cielo(46), hero.firstChild);
      hero.appendChild(luces());
      var logo = hero.querySelector("img.logo");
      if (logo){ var wl = envolverLogo(logo); wl.style.alignSelf = "flex-start"; wl.style.width = "min(320px,80%)"; logo.style.width = "100%"; estrellaEn(wl); }
      var lead = hero.querySelector(".lead");
      if (lead){
        var vv = document.createElement("p"); vv.className = "nv-verso";
        vv.innerHTML = esc(versoHoy[0]) + "<span>" + esc(versoHoy[1]) + " · RVR 1960</span>";
        lead.parentNode.insertBefore(vv, lead.nextSibling);
      }
      var foot = document.getElementById("foot");
      if (foot && !document.querySelector(".nv-banner")){
        var mf = mensajeFecha(), nom = nombre();
        var b = document.createElement("section"); b.className = "nv-banner";
        b.innerHTML = '<div class="nv-card">' +
          '<div class="nv-txt">' +
            '<p class="nv-kick">Navidad ' + H.y + ' · Malhuayza Motors</p>' +
            '<h2 class="nv-saludo">' + (nom ? "Feliz Navidad, <em>" + esc(nom) + "</em>" : "Feliz <em>Navidad</em>") + '</h2>' +
            '<div class="nv-cuenta"><b>' + esc(mf.grande) + '</b><span>' + esc(mf.chico) + '</span></div>' +
            '<p class="nv-rota" id="nv-rota"></p>' +
          '</div>' +
          '<div class="nv-escena">' + ESCENA + '</div></div>';
        b.querySelector(".nv-card").insertBefore(cielo(36), b.querySelector(".nv-card").firstChild);
        foot.parentNode.insertBefore(b, foot);
        rotarVersos(document.getElementById("nv-rota"));
      }
    }

    // Encabezado de cada herramienta
    var head = document.querySelector("header.mm-head");
    if (head && !head.querySelector(".nv-cielo")){
      head.insertBefore(cielo(34), head.firstChild);
      head.appendChild(luces());
      var ml = head.querySelector(".mm-logo"); if (ml){ ml.style.position = "relative"; estrellaEn(ml); }
      var fr = document.createElement("div"); fr.className = "nv-franja";
      fr.innerHTML = '<span class="nv-mini">' + ESTRELLA + '</span><q>' + esc(versoHoy[0]) + '</q><b>' + esc(versoHoy[1]) + '</b>';
      head.parentNode.insertBefore(fr, head.nextSibling);
    }

    if (!document.querySelector(".nv-boton")) boton(!!login);
    if (!document.querySelector(".nv-lienzo")) lienzo(!!login);
    if (!login) saludo(tool);
    vigilarGuardados();
  }

  function rotarVersos(el){
    if (!el) return;
    var i = nDia % VERSOS.length;
    var pinta = function(){ el.innerHTML = "“" + esc(VERSOS[i][0]) + "”<b>" + esc(VERSOS[i][1]) + "</b>"; };
    pinta();
    setInterval(function(){
      if (!animar || document.hidden) return;
      el.style.opacity = 0;
      setTimeout(function(){ i = (i + 1) % VERSOS.length; pinta(); el.style.opacity = 1; }, 500);
    }, 12000);
  }

  /* Saludo personal: una vez al día por equipo */
  function saludo(){
    var nom = nombre(); if (!nom) return;
    var k = "mm-nv-saludo", hoy = H.y + "-" + H.m + "-" + H.d;
    try { if (localStorage.getItem(k) === hoy) return; localStorage.setItem(k, hoy); } catch(e){}
    var a = document.createElement("div"); a.className = "nv-aviso"; a.setAttribute("role", "status");
    var txt = H.m === 1 ? "¡Feliz año, <em>" + esc(nom) + "</em>! Dios bendiga tu " + H.y : "¡Feliz Navidad, <em>" + esc(nom) + "</em>! Cristo nació";
    a.innerHTML = "<i>" + ESTRELLA + "</i><span>" + txt + "</span>";
    document.body.appendChild(a);
    setTimeout(function(){ a.classList.add("ver"); }, 400);
    setTimeout(function(){ a.classList.remove("ver"); setTimeout(function(){ a.remove(); }, 700); }, 5600);
  }

  /* ---------- Botón de animaciones ---------- */
  function boton(enLogin){
    var b = document.createElement("button");
    b.type = "button"; b.className = "nv-boton" + (enLogin ? " nv-keep" : "");
    var pinta = function(){
      b.setAttribute("aria-pressed", String(animar));
      b.title = animar ? "Apagar las animaciones navideñas" : "Prender las animaciones navideñas";
      b.setAttribute("aria-label", b.title);
    };
    b.innerHTML = ESTRELLA; pinta();
    b.onclick = function(){
      animar = !animar; guardarPref(animar ? "on" : "off");
      document.documentElement.classList.toggle("nv-anim", animar);
      pinta();
      if (animar && window.__nvArranca) window.__nvArranca();
    };
    document.body.appendChild(b);
  }

  /* ---------- Destellos que caen + celebración ---------- */
  function lienzo(enLogin){
    var cv = document.createElement("canvas");
    cv.className = "nv-lienzo" + (enLogin ? " nv-keep" : ""); cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    var ctx = cv.getContext("2d"), W = 0, Hh = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cae = [], chispas = [], corriendo = false, ultimo = 0;
    function tam(){ W = innerWidth; Hh = innerHeight; cv.width = W * dpr; cv.height = Hh * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    tam(); addEventListener("resize", tam);
    var N = W < 700 ? 16 : 28;
    function nueva(arriba){
      return {x: Math.random() * W, y: arriba ? -10 - Math.random() * 60 : Math.random() * Hh, r: 1.6 + Math.random() * 3.2,
        v: 10 + Math.random() * 22, f: Math.random() * 6.28, a: .35 + Math.random() * .6, oro: Math.random() < .6};
    }
    for (var i = 0; i < N; i++) cae.push(nueva(false));
    function estrella(x, y, r, color, alfa){
      ctx.globalAlpha = alfa; ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 2); ctx.quadraticCurveTo(x, y, x + r * 2, y); ctx.quadraticCurveTo(x, y, x, y + r * 2);
      ctx.quadraticCurveTo(x, y, x - r * 2, y); ctx.quadraticCurveTo(x, y, x, y - r * 2); ctx.fill();
    }
    function cuadro(t){
      var dt = Math.min(.05, (t - (ultimo || t)) / 1000); ultimo = t;
      ctx.clearRect(0, 0, W, Hh);
      if (animar){
        for (var i = 0; i < cae.length; i++){
          var p = cae[i]; p.f += dt * 1.4; p.y += p.v * dt; p.x += Math.sin(p.f) * 12 * dt;
          if (p.y > Hh + 12) cae[i] = nueva(true);
          estrella(p.x, p.y, p.r, p.oro ? "#F6C453" : "#FFF3CF", p.a * (.55 + .45 * Math.sin(p.f * 2)));
        }
      }
      for (var j = chispas.length - 1; j >= 0; j--){
        var c = chispas[j]; c.t += dt; c.vy += 260 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
        var vida = 1 - c.t / c.d;
        if (vida <= 0){ chispas.splice(j, 1); continue; }
        estrella(c.x, c.y, c.r * (.6 + vida * .6), c.col, Math.max(0, vida));
      }
      ctx.globalAlpha = 1;
      if ((animar || chispas.length) && !document.hidden && !document.documentElement.classList.contains("nv-quieto")){ requestAnimationFrame(cuadro); }
      else { corriendo = false; ctx.clearRect(0, 0, W, Hh); }
    }
    function arranca(){ if (!corriendo){ corriendo = true; ultimo = 0; requestAnimationFrame(cuadro); } }
    window.__nvArranca = arranca;
    document.addEventListener("visibilitychange", function(){ if (!document.hidden) arranca(); });
    window.__nvCelebrar = function(x, y){
      if (!animar) return;
      var col = ["#F6C453", "#FFE7A3", "#FFFFFF", "#FF4D57", "#3FD07A"];
      for (var k = 0; k < 70; k++){
        var ang = Math.random() * Math.PI * 2, vel = 120 + Math.random() * 300;
        chispas.push({x: x, y: y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 180, r: 2 + Math.random() * 3.5, t: 0, d: 1.1 + Math.random() * .9, col: col[k % col.length]});
      }
      arranca();
    };
    arranca();
  }

  /* Celebra cuando una herramienta muestra un mensaje verde (guardado, registrado, enviado…) */
  var vigilando = false;
  function vigilarGuardados(){
    if (vigilando || !window.MutationObserver) return; vigilando = true;
    var ya = new WeakSet();
    var revisa = function(){
      document.querySelectorAll(".msg.good").forEach(function(m){
        if (m.hidden || !m.offsetParent){ ya.delete(m); return; }
        if (ya.has(m)) return; ya.add(m);
        var r = m.getBoundingClientRect();
        if (window.__nvCelebrar) window.__nvCelebrar(r.left + r.width / 2, Math.max(60, r.top + 10));
      });
    };
    new MutationObserver(revisa).observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"]});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
})();
