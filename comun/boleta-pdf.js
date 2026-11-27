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

  async function textoPdf(file){
    var lib = await cargarPdfJs();
    var pdf = await lib.getDocument({data: new Uint8Array(await file.arrayBuffer())}).promise;
    var partes = [];
    for (var n = 1; n <= pdf.numPages; n++){
      var pg = await pdf.getPage(n);
      var tc = await pg.getTextContent();
      partes.push(tc.items.map(function(i){ return i.str; }).join(" "));
    }
    return partes.join(" ").replace(/\s+/g, " ").trim();
  }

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
})();
