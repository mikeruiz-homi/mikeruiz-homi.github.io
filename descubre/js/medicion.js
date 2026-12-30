/* Medición propia AppsMike (2026-12-14, fallo de Mike): visitas y clics de salida con el UTM
   de la pieza que trajo a la persona. Sin cookies, sin IP, sin huella y sin terceros:
   solo página, destino y etiquetas utm_* de la llegada. El UTM vive solo en sessionStorage
   (muere al cerrar la pestaña) para atribuir el clic a su pieza. Respeta Do Not Track.
   Receptor: el mismo Apps Script de la lista de aviso, pestaña «Eventos». */
(function () {
  "use strict";
  const MED_ENDPOINT = "https://script.google.com/macros/s/AKfycby8jNkHAFO1ImfmI9fNLq2DiYGPGAG69XZ5lfFWOLUdL-OiQVya5VeJJi914DTFksYEAA/exec";
  if (!MED_ENDPOINT || MED_ENDPOINT.indexOf("__") === 0) return;
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
  const q = new URLSearchParams(location.search);
  let utm = {};
  try { utm = JSON.parse(sessionStorage.getItem("appsmike_utm") || "{}"); } catch (_) {}
  let nuevo = false;
  ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach((k) => {
    const v = q.get(k);
    if (v) { utm[k] = v.slice(0, 120); nuevo = true; }
  });
  if (nuevo) { try { sessionStorage.setItem("appsmike_utm", JSON.stringify(utm)); } catch (_) {} }
  function enviar(evento, destino) {
    const d = new FormData();
    d.append("tipo", "medicion");
    d.append("evento", evento);
    d.append("pagina", location.pathname);
    d.append("destino", destino || "");
    ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach((k) => d.append(k, utm[k] || ""));
    let ref = "";
    try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (_) {}
    d.append("ref", ref);
    try { if (navigator.sendBeacon && navigator.sendBeacon(MED_ENDPOINT, d)) return; } catch (_) {}
    try { fetch(MED_ENDPOINT, { method: "POST", mode: "no-cors", body: d, keepalive: true }); } catch (_) {}
  }
  enviar("visita", "");
  document.addEventListener("click", function (e) {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    let destino = "";
    if (a.dataset && a.dataset.red) destino = "red:" + a.dataset.red;
    else if (href.indexOf("apps.apple.com") >= 0) {
      const m = href.match(/\/app\/([^\/]+)\//);
      destino = "appstore:" + (m ? m[1] : "app");
    } else if (href.indexOf("mailto:") === 0) destino = "correo:soporte";
    else if (/^https?:\/\//.test(href) && a.hostname && a.hostname !== location.hostname) destino = "externo:" + a.hostname;
    else return;
    enviar("clic", destino);
  }, true);
})();
