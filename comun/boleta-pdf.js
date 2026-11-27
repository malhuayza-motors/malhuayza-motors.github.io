/* Lee el PDF de una boleta o factura emitida en SUNAT SOL y devuelve sus datos.
   Lo usan Carta de poder y Global Go. El PDF se lee solo en el navegador: no se sube a ningún lado.
   Si SUNAT cambia el formato del PDF, se ajustan aquí las búsquedas. */
(function(){
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  var carga = null;
  function cargarPdfJs(){
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (carga) return carga;
    carga = new Promise(function(ok, mal){
      var s = document.createElement("script");
      s.src = PDFJS + "pdf.min.js";
      s.onload = function(){ window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js"; ok(window.pdfjsLib); };
      s.onerror = function(){ carga = null; mal(new Error("No se pudo cargar el lector de PDF. Revisa tu internet.")); };
      document.head.appendChild(s);
    });
    return carga;
  }

  async function piezasPdf(file){
    var lib = await cargarPdfJs();
    var pdf = await lib.getDocument({data: new Uint8Array(await file.arrayBuffer())}).promise;
    var piezas = [];
    for (var n = 1; n <= pdf.numPages; n++){
      var pg = await pdf.getPage(n);
      var tc = await pg.getTextContent();
      tc.items.forEach(function(i){ var s = i.str.replace(/\s+/g, " ").trim(); if (s) piezas.push(s); });
    }
    return piezas;
  }
  async function textoPdf(file){ return (await piezasPdf(file)).join(" ").replace(/\s+/g, " ").trim(); }

  var KEYS = "MARCA|MODELO|CHASIS|VIN|MOTOR|COLOR ORIGINAL|COLOR ACTUAL|COLOR|DUA|AÑO DE FABRICACIÓN|AÑO MODELO|AÑO|PLACA|SERIE|CILINDRADA";
  function specs(d){
    var re = new RegExp("\\b(" + KEYS + ")\\s*:\\s*", "gi"), hits = [], m, out = {};
    while ((m = re.exec(d))) hits.push(m);
    if (hits.length) out._tipo = d.slice(0, hits[0].index).replace(/^.*\bUNIDAD\b/i, "").replace(/^[\d.\s]+/, "").trim();
    hits.forEach(function(h, i){
      var k = h[1].toUpperCase();
      if (out[k]) return;
      var v = d.slice(h.index + h[0].length, i + 1 < hits.length ? hits[i + 1].index : d.length);
      v = v.replace(/\s\d+\.\d{2,}.*$/, "");   // corta los montos que vienen después de la descripción
      out[k] = v.trim().replace(/[,;]$/, "");
    });
    return out;
  }

  window.leerBoletaPdf = async function(file){
    var t = await textoPdf(file);
    if (!/SUNAT|ELECTR[OÓ]NICA/i.test(t)) throw new Error("Ese PDF no parece una boleta o factura de SUNAT");
    var r = {texto: t};
    r.tipo = /FACTURA ELECTR/i.test(t) ? "FACTURA" : "BOLETA";
    var m = t.match(/\b([BFE][A-Z0-9]{3})\s*-\s*(\d{1,8})\b/); r.serie = m ? m[1] + "-" + m[2] : "";
    m = t.match(/Fecha de Emisi[oó]n\s*:\s*(\d{2})\/(\d{2})\/(\d{4})/i); r.fecha = m ? m[3] + "-" + m[2] + "-" + m[1] : "";
    var cli = t.split(/Señor\s*\(es\)\s*:/i)[1] || "";
    m = cli.match(/^\s*(.+?)\s+(?:DNI|RUC|CARN[EÉ]|C\.?E\.?|PASAPORTE|DOC\.?|Direcci[oó]n|Tipo de Moneda)\b/i); r.nombre = m ? m[1].trim() : "";
    m = cli.match(/\bDNI\s*:\s*(\d{8})\b/i);
    if (m){ r.docTipo = "DNI"; r.doc = m[1]; }
    else if ((m = cli.match(/\bRUC\s*:\s*(\d{11})\b/i))){ r.docTipo = "RUC"; r.doc = m[1]; }
    else if ((m = cli.match(/\b(?:CARN[EÉ][^:]{0,25}|C\.?E\.?)\s*:\s*([A-Z0-9]+)/i))){ r.docTipo = "CE"; r.doc = m[1]; }
    else { r.docTipo = ""; r.doc = ""; }
    m = cli.match(/Direcci[oó]n(?: del Cliente)?\s*:\s*(.+?)\s+(?:Tipo de Moneda|Observaci[oó]n|Fecha|Cantidad)\b/i); r.direccion = m ? m[1].trim() : "";
    var obs = (t.match(/Observaci[oó]n\s*:(.*?)Cantidad/i) || [, ""])[1];
    m = obs.match(/\b9\d{2}\s?\d{3}\s?\d{3}\b/); r.celular = m ? m[0] : "";
    m = t.match(/Importe Total\s*:\s*S\/\s*([\d,]+\.\d{2})/i); r.total = m ? m[1].replace(/,/g, "") : "";
    var desc = (t.match(/Descripci[oó]n.*?Importe de Venta\s*\(\*+\)\s*(.*?)(?:Otros Cargos|Importe Total|Op\. Gravada)/i) || [, ""])[1];
    r.specs = specs(desc || t);
    return r;
  };

  /* ---------- Comprobante completo (para la herramienta Comprobantes) ----------
     Devuelve el mismo formato que la lectura del XML. El PDF de SUNAT no trae el valor resumen (hash). */
  var UMS = {UNIDAD: "NIU", UNIDADES: "NIU", SERVICIO: "ZZ", KILOGRAMO: "KGM", LITRO: "LTR", GALON: "GLL", METRO: "MTR", CAJA: "BX", PAQUETE: "PK", JUEGO: "SET", PAR: "PR", KIT: "KT", DOCENA: "DZN", BOLSA: "BG", BOTELLA: "BO"};
  var n2 = function(s){ var v = parseFloat(String(s || "").replace(/,/g, "")); return isNaN(v) ? 0 : v; };
  function monto(t, etiqueta){
    var m = t.match(new RegExp(etiqueta + "\\s*:\\s*(?:S\\/|US\\$|\\$|€)?\\s*(-?[\\d,]+\\.\\d{2})", "i"));
    return m ? n2(m[1]) : 0;
  }
  window.leerComprobantePdf = async function(file){
    var piezas = await piezasPdf(file);
    var t = piezas.join(" ").replace(/\s+/g, " ").trim();
    var tm = t.match(/(BOLETA DE VENTA ELECTR[OÓ]NICA|FACTURA ELECTR[OÓ]NICA|NOTA DE CR[EÉ]DITO ELECTR[OÓ]NICA|NOTA DE D[EÉ]BITO ELECTR[OÓ]NICA)/i);
    if (!tm) throw new Error("no parece una boleta, factura o nota de SUNAT");
    var titulo = tm[1].toUpperCase();
    var tipo = /^FACTURA/.test(titulo) ? "01" : /CR[EÉ]DITO/.test(titulo) ? "07" : /D[EÉ]BITO/.test(titulo) ? "08" : "03";
    var TIPOS = {"01":"FACTURA ELECTRÓNICA","03":"BOLETA DE VENTA ELECTRÓNICA","07":"NOTA DE CRÉDITO ELECTRÓNICA","08":"NOTA DE DÉBITO ELECTRÓNICA"};
    var CORTO = {"01":"Factura","03":"Boleta","07":"Nota de crédito","08":"Nota de débito"};

    /* Emisor: los renglones que están antes del título (nombre comercial, razón social, dirección) */
    var it = piezas.findIndex(function(p){ return /ELECTR[OÓ]NICA/i.test(p); });
    var cab = piezas.slice(0, it < 0 ? 0 : it);
    var ir = cab.findIndex(function(p){ return /\b(E\.?I\.?R\.?L|S\.?A\.?C|S\.?R\.?L|S\.?A\.?A|S\.?A)\.?$/i.test(p); });
    var emisor = {
      ruc: ((t.match(/RUC\s*:?\s*(\d{11})/i) || [])[1] || ""),
      comercial: ir > 0 ? cab.slice(0, ir).join(" ") : "",
      razon: ir >= 0 ? cab[ir] : (cab[0] || ""),
      direccion: (ir >= 0 ? cab.slice(ir + 1) : cab.slice(1)).join(", ").replace(/\s+-\s+/g, " - ")
    };

    var m = t.match(/\b([BFE][A-Z0-9]{3})\s*-\s*(\d{1,8})\b/);
    var serie = m ? m[1] : "", numero = m ? m[2] : "";
    var fdmy = function(re){ var x = t.match(re); return x ? x[3] + "-" + x[2] + "-" + x[1] : ""; };

    var cli = t.split(/Señor\s*\(es\)\s*:/i)[1] || "";
    var nombre = ((cli.match(/^\s*(.+?)\s+(?:DNI|RUC|CARN[EÉ]|C\.?E\.?|PASAPORTE|DOC\.?|Direcci[oó]n|Tipo de Moneda)\b/i) || [])[1] || "").trim();
    var doc = "", docTipo = "";
    if ((m = cli.match(/\bDNI\s*:\s*(\d{8})\b/i))){ doc = m[1]; docTipo = "1"; }
    else if ((m = cli.match(/\bRUC\s*:\s*(\d{11})\b/i))){ doc = m[1]; docTipo = "6"; }
    else if ((m = cli.match(/\b(?:CARN[EÉ][^:]{0,25}|C\.?E\.?)\s*:\s*([A-Z0-9]+)/i))){ doc = m[1]; docTipo = "4"; }
    var cdir = ((cli.match(/Direcci[oó]n(?: del Cliente)?\s*:\s*(.+?)\s+(?:Tipo de Moneda|Observaci[oó]n|Fecha|Forma de pago|Cantidad)\b/i) || [])[1] || "").trim();

    var monTxt = ((t.match(/Tipo de Moneda\s*:\s*([A-ZÁÉÍÓÚ]+)/i) || [])[1] || "SOLES").toUpperCase();
    var moneda = /D[OÓ]LAR/.test(monTxt) ? "USD" : /EURO/.test(monTxt) ? "EUR" : "PEN";

    var obsTxt = ((t.match(/Observaci[oó]n\s*:\s*(.*?)\s+(?:Cantidad|Forma de pago)\b/i) || [])[1] || "").trim();
    var letras = ((t.match(/(SON\s*:?\s*.+?(?:SOLES|D[OÓ]LARES(?: AMERICANOS)?|EUROS))/i) || [])[1] || "").trim();
    var formaTxt = ((t.match(/Forma de pago\s*:\s*(Contado|Cr[eé]dito)/i) || [])[1] || "");
    var forma = formaTxt ? (/^contado$/i.test(formaTxt) ? "Contado" : "Crédito") : "";
    var cuotas = [], re = /Cuota\s*0*(\d+)\D{0,20}?(\d{2})\/(\d{2})\/(\d{4})\D{0,20}?([\d,]+\.\d{2})/gi;
    while ((m = re.exec(t))) cuotas.push({n: m[1], fecha: m[4] + "-" + m[3] + "-" + m[2], monto: n2(m[5])});

    var tot = {
      gravada: monto(t, "Op\\.?\\s*Gravada"), igv: monto(t, "IGV"), exonerada: monto(t, "Op\\.?\\s*Exonerada"),
      inafecta: monto(t, "Op\\.?\\s*Inafecta"), gratuita: monto(t, "Op\\.?\\s*Gratuita"), exportacion: monto(t, "Op\\.?\\s*Exportaci[oó]n"),
      isc: monto(t, "ISC"), icbper: monto(t, "ICBPER"), otros: monto(t, "Otros Tributos"),
      descuentos: monto(t, "Descuentos?"), cargos: monto(t, "Otros Cargos"), anticipos: monto(t, "Anticipos?"),
      total: monto(t, "Importe Total")
    };

    /* Líneas: Cantidad, Unidad, Descripción, Valor unitario, Descuento, Importe */
    var tabla = ((t.match(/Importe de Venta\s*\(\*+\)\s*(.*?)\s*(?:Otros Cargos|Op\.?\s*Gravada|Importe Total|\(\*\)\s*Sin impuestos)/i) || [])[1] || "");
    var lineas = [], rl = /(\d+(?:\.\d+)?)\s+([A-ZÁÉÍÓÚÑ]+)\s+(.+?)\s+(-?[\d,]+\.\d+)\s+(-?[\d,]+\.\d+)\s+(-?[\d,]+\.\d+)(?=\s+\d+(?:\.\d+)?\s+[A-ZÁÉÍÓÚÑ]+\s|\s*$)/g;
    while ((m = rl.exec(tabla))){
      var cant = n2(m[1]), imp = n2(m[6]), um = m[2].toUpperCase();
      lineas.push({cant: cant, um: UMS[um] || um, codigo: "", desc: m[3].trim(), valorUnit: n2(m[4]),
        precioUnit: cant ? imp / cant : imp, importe: imp, gratis: false});
    }
    if (!lineas.length && tabla) lineas.push({cant: 1, um: "NIU", codigo: "", desc: tabla, valorUnit: 0, precioUnit: tot.total, importe: tot.total, gratis: false});

    var ref = ((t.match(/Documento (?:que modifica|de referencia)\s*:?\s*([BFE][A-Z0-9]{3}\s*-\s*\d+)/i) || [])[1] || "").replace(/\s+/g, "");
    var motivo = ((t.match(/Motivo(?: o sustento)?\s*:\s*(.+?)\s+(?:Cantidad|Tipo de Moneda|Observaci)/i) || [])[1] || "").trim();

    return {
      fileName: file.name, tipo: tipo, nombreTipo: TIPOS[tipo], corto: CORTO[tipo],
      id: serie + "-" + numero, serie: serie, numero: numero,
      fecha: fdmy(/Fecha de Emisi[oó]n\s*:\s*(\d{2})\/(\d{2})\/(\d{4})/i), hora: "",
      vence: fdmy(/Fecha de Vencimiento\s*:\s*(\d{2})\/(\d{2})\/(\d{4})/i),
      moneda: moneda, letras: letras, obs: obsTxt ? [obsTxt] : [],
      emisor: emisor, cliente: {doc: doc, docTipo: docTipo, nombre: nombre, direccion: cdir},
      forma: forma, cuotas: cuotas, tot: tot, lineas: lineas, ref: ref, motivo: motivo,
      hash: "", desdePdf: true
    };
  };
})();
