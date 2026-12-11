/* «Avísame cuando esté publicada»: valida y manda nombre, correo y consentimientos al Apps Script (Google Sheet).
   Fuente única: appsmike.com/tools/avisame/avisame.js. insertar.py lo copia a cada sitio y pone la URL en ENDPOINT. */
(function () {
  "use strict";
  const ENDPOINT = "https://script.google.com/macros/s/AKfycby8jNkHAFO1ImfmI9fNLq2DiYGPGAG69XZ5lfFWOLUdL-OiQVya5VeJJi914DTFksYEAA/exec";
  const VERSION_TEXTO = "2026-12-11"; // versión del texto de consentimiento; cámbiala si cambias esos textos
  const CORREO_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      ["nombre", "correo", "apps", "aviso"].forEach((k) => err(k, ""));
      decir("");

      const nombre = form.elements.nombre.value.trim();
      const correo = form.elements.correo.value.trim();
      const apps = form.dataset.app
        ? [form.dataset.app]
        : [...form.querySelectorAll('input[name="apps"]:checked')].map((c) => c.value);
      const fallas = [];
      if (nombre.length < 2) fallas.push(["nombre", "Escribe tu nombre."]);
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
        nombre: nombre,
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
    t.textContent = "Listo, " + nombre.split(/\s+/)[0] + ".";
    const p = document.createElement("p");
    p.textContent = "Te escribimos en cuanto esté en el App Store.";
    caja.append(t, p);
    form.replaceWith(caja);
    caja.focus();
  }
})();
