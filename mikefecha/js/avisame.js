/* «Avísame cuando esté publicada»: valida y manda nombre, correo y consentimientos al Apps Script (Google Sheet).
   Fuente única: tools/avisame/avisame.js del hub. insertar.py lo copia a cada sitio y pone la URL en ENDPOINT. */
(function () {
  "use strict";
  const ENDPOINT = "https://script.google.com/macros/s/AKfycby8jNkHAFO1ImfmI9fNLq2DiYGPGAG69XZ5lfFWOLUdL-OiQVya5VeJJi914DTFksYEAA/exec";
  const VERSION_TEXTO = "2026-12-12"; // versión del texto de consentimiento; cámbiala si cambias esos textos
  const CORREO_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // El nombre es opcional. El Apps Script desplegado rechaza menos de 2 letras, así que se manda este marcador.
  const SIN_NOMBRE = "(sin nombre)";

  document.querySelectorAll("form[data-avisame]").forEach(iniciar);

  function iniciar(form) {
    const estado = form.querySelector("[data-av-estado]");
    const boton = form.querySelector("[data-av-enviar]");
    const err = (k, msg) => {
      const s = form.querySelector('[data-av-err="' + k + '"]');
      if (s) s.textContent = msg || "";
      const campo = k === "apps" ? null : form.elements[k];
      if (campo && campo.setAttribute) campo.setAttribute("aria-invalid", msg ? "true" : "false");
    };
    const decir = (msg, mal) => { estado.textContent = msg; estado.classList.toggle("av-mal", !!mal); };

    // «Todas las apps» marca de verdad cada casilla: se envían los valores de las apps, no un valor «todas».
    const todas = form.querySelector("[data-av-todas]");
    const casillas = [...form.querySelectorAll('input[name="apps"]')];
    if (todas) {
      const reflejar = () => {
        const n = casillas.filter((c) => c.checked).length;
        todas.checked = n === casillas.length;
        todas.indeterminate = n > 0 && n < casillas.length;
      };
      todas.addEventListener("change", () => casillas.forEach((c) => { c.checked = todas.checked; }));
      casillas.forEach((c) => c.addEventListener("change", reflejar));
      reflejar(); // por si el navegador restaura casillas al volver atrás
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      ["correo", "apps", "aviso"].forEach((k) => err(k, ""));
      decir("");

      const nombre = form.elements.nombre.value.trim();
      const correo = form.elements.correo.value.trim();
      const apps = form.dataset.app
        ? [form.dataset.app]
        : [...form.querySelectorAll('input[name="apps"]:checked')].map((c) => c.value);
      const fallas = [];
      if (!CORREO_OK.test(correo)) fallas.push(["correo", correo ? "Revisa tu correo; parece incompleto." : "Escribe tu correo."]);
      if (!apps.length) fallas.push(["apps", "Elige al menos una app."]);
      if (!form.elements.aviso.checked) fallas.push(["aviso", "Marca esta casilla para que podamos avisarte."]);
      if (fallas.length) {
        fallas.forEach(([k, m]) => err(k, m));
        const primero = fallas[0][0] === "apps" ? form.querySelector('input[name="apps"]') : form.elements[fallas[0][0]];
        if (primero) primero.focus();
        return;
      }

      // Trampa para bots: un humano no ve ni llena «sitio».
      if (form.elements.sitio && form.elements.sitio.value) return listo(form, nombre);

      if (!ENDPOINT || ENDPOINT.indexOf("__") === 0) {
        decir("El registro abre muy pronto. Vuelve en unos días.", true);
        return;
      }

      boton.setAttribute("aria-busy", "true");
      boton.disabled = true;
      decir("Enviando…");
      const datos = new URLSearchParams({
        nombre: nombre.length >= 2 ? nombre : SIN_NOMBRE,
        correo: correo,
        apps: apps.join(","),
        aviso: "si",
        mailing: form.elements.mailing.checked ? "si" : "no",
        pagina: location.pathname,
        version: VERSION_TEXTO,
      });
      try {
        // Apps Script no devuelve cabeceras CORS: se manda sin leer la respuesta.
        await fetch(ENDPOINT, { method: "POST", mode: "no-cors", body: datos });
        listo(form, nombre);
      } catch (_) {
        boton.removeAttribute("aria-busy");
        boton.disabled = false;
        decir("No pudimos enviarlo. Revisa tu conexión e inténtalo otra vez.", true);
      }
    });
  }

  function listo(form, nombre) {
    const caja = document.createElement("div");
    caja.className = "av-listo";
    caja.setAttribute("role", "status");
    caja.tabIndex = -1;
    const t = document.createElement("strong");
    t.textContent = nombre ? "Listo, " + nombre.split(/\s+/)[0] + "." : "Listo.";
    const p = document.createElement("p");
    p.textContent = "Te escribiremos con las novedades de MikeFecha.";
    caja.append(t, p);
    form.replaceWith(caja);
    caja.focus();
  }
})();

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
