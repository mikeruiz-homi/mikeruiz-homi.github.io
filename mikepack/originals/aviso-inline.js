/* «Avísame cuando salga» inline en teasers Originals: mismo destino que la lista de aviso del hub. */
(function () {
  "use strict";
  var ENDPOINT = "https://script.google.com/macros/s/AKfycby8jNkHAFO1ImfmI9fNLq2DiYGPGAG69XZ5lfFWOLUdL-OiQVya5VeJJi914DTFksYEAA/exec";
  var CORREO_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  document.querySelectorAll("form[data-aviso-pack]").forEach(function (form) {
    var estado = form.querySelector("[data-av-estado]");
    var boton = form.querySelector("button[type=submit]");
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var nombre = form.elements.nombre.value.trim();
      var correo = form.elements.correo.value.trim();
      function decir(m, mal) { estado.textContent = m; estado.classList.toggle("av-mal", !!mal); }
      if (!CORREO_OK.test(correo)) { decir(correo ? "Revisa tu correo; parece incompleto." : "Escribe tu correo.", true); form.elements.correo.focus(); return; }
      if (!form.elements.aviso.checked) { decir("Marca la casilla para que podamos avisarte.", true); form.elements.aviso.focus(); return; }
      if (form.elements.sitio.value) { return listo(); }
      boton.disabled = true; decir("Enviando\u2026");
      var datos = new URLSearchParams({
        nombre: nombre.length >= 2 ? nombre : "(sin nombre)",
        correo: correo, apps: "mikepack", aviso: "si", mailing: "no",
        pagina: location.pathname + "#" + form.dataset.avisoPack,
        pack: form.dataset.avisoPack, semana: form.dataset.semana || "",
        fecha: form.dataset.fecha || "", version: "2026-12-12"
      });
      try {
        await fetch(ENDPOINT, { method: "POST", mode: "no-cors", body: datos });
        listo();
      } catch (_) {
        boton.disabled = false;
        decir("No pudimos enviarlo. Revisa tu conexión e inténtalo otra vez.", true);
      }
      function listo() {
        var caja = document.createElement("div");
        caja.className = "av-listo-inline"; caja.setAttribute("role", "status"); caja.tabIndex = -1;
        caja.innerHTML = "<strong>Listo" + (nombre ? ", " + nombre.split(/\s+/)[0].replace(/[<>&]/g, "") : "") + ".</strong> Te avisamos por correo cuando salga este pack.";
        form.replaceWith(caja); caja.focus();
      }
    });
  });
})();
