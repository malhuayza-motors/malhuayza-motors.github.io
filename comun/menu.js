/* Menú común de las herramientas de Malhuayza Motors.
   Para agregar una herramienta nueva, añádela a HERRAMIENTAS: aparece en el menú y en la página de inicio.

   INICIO DE SESIÓN: SISTEMA_API es la dirección de la aplicación web de Apps Script "Sistema de Herramientas"
   (termina en /exec). Si está vacía, la página funciona como antes, sin usuarios.
   Quién ve qué herramienta se maneja en el Sheet "Usuarios Herramientas" (Drive > 08 Sistema de Herramientas). */
(function(){
  var SISTEMA_API = "https://script.google.com/macros/s/AKfycbyFAsdHBhNW1M7_ZONhdAPDYBh5dw5d5uY49GzoPD01pldj87pqZhOgQLvqc-sZ0Us0/exec";
  /* ID de cliente de Google (público) para el botón "Ingresar con Google". */
  var GOOGLE_CLIENT_ID = "597618726415-o8jmhobr63idb3kgagq8il9hcdqfs83g.apps.googleusercontent.com";

  var HERRAMIENTAS = [
    { id: "comprobantes", ruta: "comprobantes/", titulo: "Comprobantes",
      desc: "Convierte el XML de la boleta o factura de SUNAT en un comprobante con el diseño de la tienda y descárgalo en PDF.",
      icono: '<path d="M6 2h9l5 5v15H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 2v5h5M9 12h8M9 16h8M9 8h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
    { id: "carta-poder", ruta: "carta-poder/", titulo: "Carta de poder",
      desc: "Genera la carta para recoger la placa en la Cámara de Comercio, con los datos de la boleta, lista para imprimir.",
      icono: '<rect x="3" y="7" width="18" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 12h3M12.5 12h4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 7V5.5M16 7V5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
    { id: "global-go", ruta: "global-go/", titulo: "Global Go",
      desc: "Llena los documentos del financiamiento Global Go (pasos 1, 2, 4, 5 y acta de entrega) con los datos del cliente, listos para imprimir.",
      icono: '<rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18" stroke="currentColor" stroke-width="1.8"/><path d="M7 14.5h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
    { id: "rotulo-envio", ruta: "rotulo-envio/", titulo: "Rótulo de envío",
      desc: "Arma el rótulo del pedido (1 o 4 por hoja A4) pegando el mensaje del cliente. Los clientes se guardan y se llenan solos con el DNI.",
      icono: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 7.5 12 12l9-4.5M12 12v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' },
    { id: "registro-venta", ruta: "registro-venta/", titulo: "Registro de venta",
      desc: "Envía el PDF y el XML de la boleta de un vehículo vendido para que quede registrado en las ventas.",
      icono: '<path d="M6 2h9l5 5v15H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 2v5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 18v-7M9.8 14 13 10.8l3.2 3.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: "pagos", ruta: "pagos/", titulo: "Pagos",
      desc: "Guarda la foto del baucher o la captura de un pago (letras, préstamos, vehículos, repuestos) en su carpeta, con el nombre y el TC SUNAT puestos solos.",
      icono: '<rect x="2.5" y="6" width="19" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 9.5v5M18 9.5v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
    { id: "caja", ruta: "caja/", titulo: "Cierre de caja",
      desc: "Registra el efectivo y el Yape/transferencias del día. Pasa al instante a la hoja Caja Diaria y avisa si esa fecha ya tenía registro.",
      icono: '<path d="M4 10h16v10H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 10V5h7v5M4 15h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 7.5h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17.6" r="0.9" fill="currentColor"/>' },
    { id: "merch", ruta: "merch/", titulo: "Merch Navidad",
      desc: "Registra el regalo navideño que se lleva cada cliente (nombre, DNI y boleta) y mira cuánto queda de cada artículo.",
      icono: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M2.5 9h19M12 9v11.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 9c-1.5-3.5-5.5-4.2-5.5-1.6C6.5 9 12 9 12 9zM12 9c1.5-3.5 5.5-4.2 5.5-1.6C17.5 9 12 9 12 9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' },
    { id: "en-camino", ruta: "en-camino/", titulo: "En camino",
      desc: "Registra los pedidos de unidades cuya factura aún no llega: modelo, colores, cantidad y costo. Se marcan solos al llegar la factura.",
      icono: '<path d="M2.5 7h11v9h-11z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13.5 10h4l3 3v3h-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="17.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/>' },
    { id: "mi-puesto", ruta: "mi-puesto/", titulo: "Mi puesto",
      desc: "Tu avance del mes frente a tus metas, el bono estimado y tus tareas con foto del día.",
      icono: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
    { id: "tablero", ruta: "tablero/", titulo: "Tablero del Administrador",
      desc: "Revisa las fotos de evidencia, el avance de cada colaborador, los pendientes vencidos y el taller.",
      icono: '<rect x="3" y="3" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13" y="3" width="8" height="5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13" y="10" width="8" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3" y="13" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/>' },
    { id: "pendientes", ruta: "pendientes/", titulo: "Pendientes",
      desc: "Anota lo que tienes por hacer, con prioridad, lugar y fecha límite. Marca su avance y ciérralo cuando esté listo.",
      icono: '<rect x="4" y="3.5" width="16" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 9l1.6 1.6L12.5 7.7M8 15l1.6 1.6 2.9-2.9M14.5 9.5H17M14.5 15.5H17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: "taller", ruta: "taller/", titulo: "Taller",
      desc: "Registra cada moto que entra al taller con fotos, su avance hasta la entrega y avisa al cliente por WhatsApp cuando está lista.",
      icono: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.5 17.2l3.3 3.3 5.8-5.8a4 4 0 0 0 5.1-5.4l-2.4 2.4-2.6-.7-.7-2.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' }
  ];
  var src = document.currentScript && document.currentScript.src;
  var BASE = src ? new URL("..", src).href : "./";
  var actual = document.body ? document.body.getAttribute("data-tool") : "";

  /* Decoración de temporada (Navidad: 1 dic – 6 ene). Se activa sola según la fecha; ver comun/navidad.js */
  (function(){ var n = document.createElement("script"); n.src = BASE + "comun/navidad.js"; (document.head || document.documentElement).appendChild(n); })();

  /* ---------- Sesión ---------- */
  var CLAVE = "mm-sesion";
  function leerSesion(){ try { return JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch(e){ return null; } }
  function guardarSesion(s){ try { s ? localStorage.setItem(CLAVE, JSON.stringify(s)) : localStorage.removeItem(CLAVE); } catch(e){} }
  var sesion = SISTEMA_API ? leerSesion() : null;
  /* Sesiones antiguas (con PIN) o vencidas (la sesión se cierra a las 7:00 p.m.) piden entrar otra vez. */
  if (sesion && (!sesion.token || !sesion.herramientas || !sesion.exp || Date.now() > sesion.exp)) { sesion = null; guardarSesion(null); }
  if (sesion) setTimeout(function(){ guardarSesion(null); alert("Tu sesión se cerró (hora de cierre). Ingresa otra vez con Google."); location.reload(); }, Math.min(sesion.exp - Date.now(), 2147000000));

  function salir(){ guardarSesion(null); try { google.accounts.id.disableAutoSelect(); } catch(e){} location.href = BASE; }
  /* Llamada al servidor del sistema. Agrega la sesión y, si venció, vuelve al inicio de sesión. */
  function llamar(datos){
    return fetch(SISTEMA_API, {method: "POST", redirect: "follow", headers: {"Content-Type": "text/plain;charset=utf-8"},
      body: JSON.stringify(Object.assign({token: sesion ? sesion.token : ""}, datos))})
      .catch(function(){ throw new Error("Sin conexión. Revisa tu internet e inténtalo otra vez."); })
      .then(function(r){ return r.json().catch(function(){ throw new Error("El sistema respondió algo inesperado. Avísale a David."); }); })
      .then(function(j){ if (j && j.sesion && sesion){ sesion = null; guardarSesion(null); alert(j.error || "Inicia sesión otra vez."); location.reload(); } return j; });
  }

  var visibles = HERRAMIENTAS;
  if (SISTEMA_API && sesion) visibles = HERRAMIENTAS.filter(function(t){ return sesion.herramientas.indexOf(t.id) !== -1; });
  window.MM = { herramientas: visibles, todas: HERRAMIENTAS, base: BASE, api: SISTEMA_API, sesion: sesion, llamar: llamar, salir: salir };

  /* Al cargar archivos, que el explorador muestre todos los archivos (no solo "Archivos personalizados").
     Cada herramienta revisa después si el archivo elegido le sirve. El selector del logo y los que tienen
     data-keep-accept (por ejemplo, el botón de cámara) se dejan como están. */
  document.addEventListener("DOMContentLoaded", function(){
    document.querySelectorAll('input[type="file"]').forEach(function(i){ if (i.id !== "logofile" && !i.hasAttribute("data-keep-accept")) i.removeAttribute("accept"); });
  });

  var css = document.createElement("link");
  css.rel = "stylesheet"; css.href = BASE + "comun/portada.css";
  document.head.appendChild(css);

  var esc = function(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };

  if (SISTEMA_API){
    var stl = document.createElement("style");
    stl.textContent =
      "html.mm-bloq body>*:not(.mm-login){display:none!important}" +
      ".mm-login{min-height:100vh;display:grid;place-items:center;padding:24px 16px;background-color:#0E1013;background-position:center;background-size:cover;background-repeat:no-repeat;position:relative;font-family:'IBM Plex Sans','Segoe UI',Roboto,Arial,sans-serif}" +
      ".mm-login::before{content:'';position:absolute;inset:0;background:rgba(10,11,14,.82)}" +
      ".mm-box{position:relative;width:100%;max-width:360px;background:#fff;color:#16191D;border-radius:16px;padding:26px 22px;box-shadow:0 20px 50px rgba(0,0,0,.4);display:flex;flex-direction:column;gap:12px}" +
      ".mm-box img{height:58px;width:auto;align-self:center}" +
      ".mm-box h2{font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-weight:700;font-size:28px;margin:4px 0 0;text-align:center;line-height:1}" +
      ".mm-box p{margin:0;color:#5B6570;font-size:14px;text-align:center}" +
      ".mm-box label{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#5B6570;display:flex;flex-direction:column;gap:5px}" +
      ".mm-box input{font:inherit;font-size:18px;padding:11px 12px;border:1px solid #D5DAE0;border-radius:9px;background:#F5F6F8;color:#16191D;text-transform:none;letter-spacing:normal}" +
      ".mm-box input.pin{letter-spacing:.35em}" +
      ".mm-box input:focus{outline:2px solid #E3141D;border-color:transparent}" +
      ".mm-box button{font:inherit;font-weight:700;font-size:16px;padding:13px;border:0;border-radius:10px;background:#E3141D;color:#fff;cursor:pointer}" +
      ".mm-box button:disabled{opacity:.6}" +
      ".mm-box .err{background:#FDE8E6;color:#B3261E;border-radius:8px;padding:9px 11px;font-size:13.5px;text-align:left}" +
      ".mm-box a{color:#B70F17;font-weight:600;text-align:center}" +
      ".mm-user{display:flex;align-items:center;gap:8px;font-size:13px;color:#E8EAED;white-space:nowrap}" +
      ".mm-user b{color:#fff}" +
      ".mm-user button{font:inherit;font-size:12.5px;font-weight:600;color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:5px 11px;cursor:pointer}" +
      ".mm-g{display:flex;justify-content:center;min-height:44px}" +
      ".mm-user.flot{align-self:flex-end;background:rgba(10,11,14,.55);padding:6px 6px 6px 12px;border-radius:999px;margin-bottom:-4px}";
    document.head.appendChild(stl);

    var pantalla = function(html){
      document.documentElement.classList.add("mm-bloq");
      var d = document.createElement("div");
      d.className = "mm-login mm-photo";
      d.innerHTML = '<div class="mm-box">' + (window.MARCA_LOGO ? '<img src="' + window.MARCA_LOGO + '" alt="Malhuayza Motors">' : '') + html + '</div>';
      document.body.insertBefore(d, document.body.firstChild);
      return d;
    };

    if (!sesion){
      var box = pantalla(
        '<h2>Herramientas de la tienda</h2><p>Ingresa con tu cuenta de Google de la empresa.</p>' +
        '<div class="mm-g" id="mm-g"><span style="color:#5B6570;font-size:14px">Cargando el botón de Google…</span></div>' +
        '<div class="err" id="mm-e" hidden></div>' +
        '<p style="font-size:12.5px">Solo entran las cuentas autorizadas. La sesión se cierra sola a las 7:00 p.m.</p>');
      var e = box.querySelector("#mm-e"), g = box.querySelector("#mm-g");
      var error = function(msg){ e.textContent = msg; e.hidden = false; };
      var alEntrar = function(resp){
        e.hidden = true; g.style.opacity = ".5";
        llamar({accion: "login_google", credencial: resp.credential})
          .then(function(j){
            if (!j.ok) throw new Error(j.error || "No se pudo ingresar.");
            guardarSesion({token: j.token, exp: j.exp, usuario: j.usuario, nombre: j.nombre, correo: j.correo, admin: j.admin, herramientas: j.herramientas});
            location.reload();
          })
          .catch(function(err){ g.style.opacity = ""; error(err.message); });
      };
      if (!GOOGLE_CLIENT_ID){ error("Falta configurar el ingreso con Google. Avísale a David."); g.innerHTML = ""; return; }
      var gs = document.createElement("script");
      gs.src = "https://accounts.google.com/gsi/client"; gs.async = true;
      gs.onerror = function(){ error("No se pudo cargar el botón de Google. Revisa tu internet y recarga."); };
      gs.onload = function(){
        google.accounts.id.initialize({client_id: GOOGLE_CLIENT_ID, callback: alEntrar, ux_mode: "popup", auto_select: false, cancel_on_tap_outside: true});
        g.innerHTML = "";
        google.accounts.id.renderButton(g, {theme: "filled_blue", size: "large", text: "signin_with", shape: "pill", locale: "es", width: 280});
      };
      document.head.appendChild(gs);
      return;
    }

    if (actual !== "inicio" && sesion.herramientas.indexOf(actual) === -1){
      pantalla('<h2>Sin acceso</h2><p>' + esc(sesion.nombre) + ', esta herramienta no está asignada a tu usuario. Si la necesitas, pídesela a David.</p>' +
        '<a href="' + BASE + '">Ir al inicio</a><a href="#" id="mm-out">Cerrar sesión</a>');
      document.getElementById("mm-out").onclick = function(ev){ ev.preventDefault(); salir(); };
      return;
    }

    /* Revisa en segundo plano si cambiaron los permisos o si el usuario fue desactivado. */
    llamar({accion: "yo"}).then(function(j){
      if (j && j.ok && JSON.stringify(j.herramientas) !== JSON.stringify(sesion.herramientas)){
        sesion.herramientas = j.herramientas; sesion.nombre = j.nombre; guardarSesion(sesion); location.reload();
      }
    }).catch(function(){});

    /* Firma digital obligatoria: antes de usar las herramientas, cada colaborador acepta sus documentos
       (perfil, guía, normas). Si cambia la versión de un documento, se vuelve a pedir. */
    var DOCS_OK = "mm-docs-ok-" + sesion.usuario;
    var okDocs = false; try { okDocs = sessionStorage.getItem(DOCS_OK) === "1"; } catch(e){}
    if (!sesion.admin && !okDocs){
      llamar({accion: "docs_estado"}).then(function(j){
        if (!j || !j.ok) return;
        if (!j.pendientes.length){ try { sessionStorage.setItem(DOCS_OK, "1"); } catch(e){} return; }
        var mostrar = function(){
          var cont = pantalla('<h2>Mis documentos</h2><p>Antes de usar las herramientas, lee cada documento y marca <b>Leí y acepto</b>.</p>' +
            j.pendientes.map(function(d, i){
              return '<div style="border:1px solid #D5DAE0;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:8px">' +
                '<div style="font-weight:600;font-size:14.5px">' + esc(d.nombre) + ' <span style="color:#5B6570;font-weight:400">v' + esc(d.version) + '</span></div>' +
                '<a href="' + esc(d.url) + '" target="_blank" rel="noopener" style="text-align:left">Abrir documento</a>' +
                '<label style="flex-direction:row;align-items:center;gap:8px;text-transform:none;letter-spacing:0;font-size:14px;color:#16191D">' +
                '<input type="checkbox" data-i="' + i + '" style="width:22px;height:22px"> Leí y acepto</label></div>';
            }).join('') +
            '<div class="err" id="mm-de" hidden></div><button type="button" id="mm-dok" disabled>Continuar</button>' +
            '<a href="#" id="mm-dout">Cerrar sesión</a>');
          var cks = cont.querySelectorAll('input[type=checkbox]'), btn = cont.querySelector('#mm-dok'), er = cont.querySelector('#mm-de');
          cks.forEach(function(c){ c.onchange = function(){ btn.disabled = [].some.call(cks, function(x){ return !x.checked; }); }; });
          cont.querySelector('#mm-dout').onclick = function(ev){ ev.preventDefault(); salir(); };
          btn.onclick = function(){
            btn.disabled = true; btn.textContent = "Guardando…"; er.hidden = true;
            j.pendientes.reduce(function(p, d){ return p.then(function(){ return llamar({accion: "docs_aceptar", id: d.id}).then(function(r){ if (!r.ok) throw new Error(r.error || "No se pudo guardar."); }); }); }, Promise.resolve())
              .then(function(){ try { sessionStorage.setItem(DOCS_OK, "1"); } catch(e){} cont.remove(); document.documentElement.classList.remove("mm-bloq"); })
              .catch(function(err){ er.textContent = err.message; er.hidden = false; btn.disabled = false; btn.textContent = "Continuar"; });
          };
        };
        if (document.body) mostrar(); else document.addEventListener("DOMContentLoaded", mostrar);
      }).catch(function(){});
    }

    var chip = function(flotante){
      var c = document.createElement("div");
      c.className = "mm-user" + (flotante ? " flot" : "");
      c.innerHTML = '<span>Hola, <b>' + esc(String(sesion.nombre).split(" ")[0]) + '</b></span><button type="button">Salir</button>';
      c.querySelector("button").onclick = salir;
      return c;
    };
    if (actual === "inicio"){
      document.addEventListener("DOMContentLoaded", function(){
        var hero = document.querySelector(".hero-in"); if (hero) hero.insertBefore(chip(true), hero.firstChild);
      });
    } else {
      window.MM._chip = chip;
    }
  }

  if (actual === "inicio") return;

  var st = document.createElement("style");
  st.textContent =
    ".mm-head{position:relative;color:#fff;background:#0E1013 center 42%/cover no-repeat;font-family:'IBM Plex Sans','Segoe UI',Roboto,Arial,sans-serif}" +
    ".mm-head::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,11,14,.92) 0%,rgba(10,11,14,.72) 50%,rgba(10,11,14,.38) 100%)}" +
    ".mm-head::after{content:'';position:absolute;left:0;right:0;bottom:0;height:3px;background:#E3141D}" +
    ".mm-in{position:relative;max-width:1500px;margin:0 auto;padding:14px 16px 17px;display:flex;align-items:center;gap:18px 26px;flex-wrap:wrap}" +
    ".mm-logo{display:block;line-height:0;flex:none}.mm-logo img{height:56px;width:auto;display:block}" +
    ".mm-nav{display:flex;gap:6px;flex-wrap:wrap;flex:1 1 auto}" +
    ".mm-nav a{color:#E8EAED;text-decoration:none;font-weight:600;font-size:14px;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06)}" +
    ".mm-nav a:hover{background:rgba(255,255,255,.14)}" +
    ".mm-nav a[aria-current=page]{background:#E3141D;border-color:#E3141D;color:#fff}" +
    ".mm-nav a:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
    ".mm-tel{font-size:12.5px;color:#C9CDD3;line-height:1.4;text-align:right}.mm-tel b{color:#fff;font-weight:600}" +
    "@media (max-width:700px){.mm-logo img{height:44px}.mm-tel{display:none}.mm-nav a{padding:7px 11px;font-size:13px}}" +
    "@media print{.mm-head{display:none!important}}";
  document.head.appendChild(st);

  var M = window.MARCA || {};
  var h = document.createElement("header");
  h.className = "mm-head mm-photo";
  var nav = '<a href="' + BASE + '"' + '>Inicio</a>' + visibles.map(function(t){
    return '<a href="' + BASE + t.ruta + '"' + (t.id === actual ? ' aria-current="page"' : '') + '>' + t.titulo + '</a>';
  }).join("");
  h.innerHTML = '<div class="mm-in">' +
    '<a class="mm-logo" href="' + BASE + '" aria-label="Inicio">' + (window.MARCA_LOGO ? '<img src="' + window.MARCA_LOGO + '" alt="Malhuayza Motors">' : '<b>MALHUAYZA MOTORS</b>') + '</a>' +
    '<nav class="mm-nav" aria-label="Herramientas">' + nav + '</nav>' +
    '<div class="mm-tel">' + (M.telefonos ? 'Tel. <b>' + M.telefonos + '</b><br>' : '') + (M.whatsapp ? 'WhatsApp <b>' + M.whatsapp + '</b>' : '') + '</div>' +
    '</div>';
  if (window.MM._chip) h.querySelector(".mm-in").appendChild(window.MM._chip(false));
  document.body.insertBefore(h, document.body.firstChild);
})();
