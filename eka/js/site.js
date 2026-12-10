/* EKA · página pública v1. Sin trackers, sin dependencias. */

/* ===== CONFIGURACIÓN: lo único que hay que llenar antes de publicar ===== */
// TODO(App Store): URL real de la ficha, p. ej. "https://apps.apple.com/mx/app/eka/idXXXXXXXXXX".
// Mientras esté vacía, los botones dicen «Muy pronto en el App Store» y no llevan a ningún lado
// (el HTML ya trae ese texto, así que sin JavaScript se ve igual).
const APP_STORE_URL = "";
/* ======================================================================= */

// La clase «js» la pone este archivo (no un script en línea): si el JS no carga, las secciones «reveal» se ven igual.
document.documentElement.classList.add("js");

(function () {
  const ready = (fn) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn) : fn());

  ready(() => {
    // --- CTA ---
    // Sin APP_STORE_URL, cada [data-cta] es un <span role="link" aria-disabled="true"> sin href.
    // Con URL, se cambia por un <a> real que conserva clases y contenido.
    if (APP_STORE_URL) {
      document.querySelectorAll("[data-cta]").forEach((el) => {
        const a = document.createElement("a");
        a.className = el.className;
        a.href = APP_STORE_URL;
        a.rel = "noopener";
        a.setAttribute("data-cta", "");
        a.innerHTML = el.innerHTML;
        const label = a.querySelector("span");
        if (label) label.textContent = "EKA en el App Store";
        el.replaceWith(a);
      });
    }

    // --- Imagen que no carga: la tarjeta muestra su texto alternativo (estado 06 del diseño) ---
    document.querySelectorAll("img.shot, .device img, img.ipad").forEach((img) => {
      const mark = () => img.classList.add("rota");
      if (img.complete && img.naturalWidth === 0 && img.currentSrc) mark();
      img.addEventListener("error", mark, { once: true });
    });

    // --- Demo «Encuentra el par» ---
    // Cartas reales: animales.deck[0] y deck[1] de datos/eka_datos.json; las dos comparten ANI-013 (Bruno).
    // «Casi. Intenta otra vez.» y «Mira el que brilla.» son textos de la app (datos/textos/es.json:6-7).
    // «¡Muy bien! Bruno está en las dos cartas.» es texto de esta página, no de la app.
    const demo = document.querySelector("[data-demo]");
    if (demo) {
      const COMUN = "013";
      const MSG = {
        inicio: "¿Quién está en las dos cartas?",
        fallo1: "Casi. Intenta otra vez.",
        pista: "Mira el que brilla.",
        bien: "¡Muy bien! Bruno está en las dos cartas.",
      };
      const msg = demo.querySelector("[data-demo-msg]");
      const piezas = [...demo.querySelectorAll("[data-pz]")];
      let fallos = 0, ok = false;
      const pintar = (ultimo) => {
        const brilla = ok || fallos >= 2;
        piezas.forEach((b) => {
          b.setAttribute("aria-pressed", String(b === ultimo));
          b.classList.toggle("brilla", brilla && b.dataset.pz === COMUN);
        });
        msg.textContent = ok ? MSG.bien : fallos === 0 ? MSG.inicio : fallos === 1 ? MSG.fallo1 : MSG.pista;
      };
      piezas.forEach((b) => b.addEventListener("click", () => {
        if (ok) return;
        if (b.dataset.pz === COMUN) ok = true; else fallos++;
        pintar(b);
      }));
      const reset = demo.querySelector("[data-demo-reset]");
      if (reset) reset.addEventListener("click", () => { fallos = 0; ok = false; pintar(null); });
    }

    // --- Mundos: con JS se ve uno a la vez; sin JS, los 5 ---
    const chips = [...document.querySelectorAll("[data-mundo]")];
    const paneles = [...document.querySelectorAll("[data-panel]")];
    const elegir = (id) => {
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.mundo === id)));
      paneles.forEach((p) => { p.hidden = p.dataset.panel !== id; });
    };
    if (chips.length) {
      chips.forEach((c) => c.addEventListener("click", () => elegir(c.dataset.mundo)));
      elegir(chips[0].dataset.mundo);
    }

    // --- FAQ: una abierta a la vez (como el diseño) ---
    const faqs = [...document.querySelectorAll("#preguntas details")];
    faqs.forEach((d) => d.addEventListener("toggle", () => {
      if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; });
    }));

    // --- Entrada al hacer scroll (respeta prefers-reduced-motion vía CSS) ---
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach((e) => io.observe(e));
  });
})();
