/* Contador — primeras 100 Super Familias (lifetime edición fundadora).
   Fuente de verdad: registro de familias CONFIRMADAS en el receptor Apps Script
   (pestaña «Fundadoras»). Nunca baja por tiempo ni por visitas.
   Fallback honesto: sin endpoint conectado o si el conteo no responde, se
   muestra «Cupo total: 100» en grande, sin inventar restantes. Solo con
   respuesta válida del endpoint se pintan los lugares disponibles.
   Uso: <div id="contador-fundadoras" data-endpoint="URL_EXEC" data-total="100">
          <div data-contador-numero>Cupo total: 100</div>
          <div data-contador-texto>lugares fundadores</div>
        </div>
        <script src="js/contador-fundadoras.js" defer></script> */
(function () {
  "use strict";
  var el = document.getElementById("contador-fundadoras");
  if (!el) return;
  var endpoint = el.getAttribute("data-endpoint") || "";
  var total = parseInt(el.getAttribute("data-total") || "100", 10);
  var num = el.querySelector("[data-contador-numero]");
  var txt = el.querySelector("[data-contador-texto]");
  if (!num || !txt) return;
  if (!endpoint || endpoint.indexOf("__") === 0) return; // sin conectar: cupo total, honesto

  function pintar(restantes) {
    restantes = Math.max(0, Math.min(total, restantes));
    num.textContent = String(restantes);
    txt.textContent = restantes === 0
      ? "lugares fundadores — cupo completo"
      : "de " + total + " lugares fundadores disponibles";
    el.setAttribute("data-restantes", String(restantes));
  }

  function leer() {
    var url = endpoint + (endpoint.indexOf("?") >= 0 ? "&" : "?") +
      "tipo=contador-fundadoras&_=" + Math.floor(Date.now() / 60000); // caché ≤60 s
    fetch(url, { method: "GET", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        if (d && d.ok === true && typeof d.restantes === "number") pintar(d.restantes);
        // respuesta inválida: se queda el fallback honesto, no se inventa número
      })
      .catch(function () { /* sin respuesta: fallback honesto ya pintado en HTML */ });
  }

  leer();
  setInterval(leer, 60000); // refresca cada minuto sin recargar (solo ya conectado)
})();
