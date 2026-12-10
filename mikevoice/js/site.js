/* MikeVoice · página pública v1. Sin trackers, sin dependencias. */

/* ===== CONFIGURACIÓN: lo único que hay que llenar antes de publicar ===== */
// TODO(App Store): URL real de la ficha, p. ej. "https://apps.apple.com/mx/app/mikevoice/idXXXXXXXXXX".
// Mientras esté vacía, los botones dicen «Muy pronto en el App Store» y no llevan a ningún lado.
const APP_STORE_URL = "";

// Privacidad y soporte viven en el paraguas (rutas fijas en el HTML). Términos: vacío = «Términos (próximamente)».
// TODO(legal): URL publicada de los términos.
const LINKS = {
  terms: "",
};
/* ======================================================================= */

// La clase `js` activa las animaciones de entrada. Se pone aquí (no en un script en línea):
// si este archivo no carga, las secciones .reveal se ven igual.
document.documentElement.classList.add("js");

(function () {
  // --- CTA ---
  // El HTML ya trae el estado «sin link»: «Muy pronto en el App Store», sin href, aria-disabled,
  // y la nota «Empieza gratis · Para iPhone · Estamos por publicarla». Así lo lee también quien no ejecuta JS.
  // Con APP_STORE_URL, cada [data-cta] se vuelve link real:
  //   · en tarjetas de plan, con su data-cta-label («Empezar gratis», «Probar Pro 1 mes», «Comprar Lifetime»);
  //   · hero y cierre (con ícono de Apple): «Descargar MikeVoice»;
  //   · botón chico de la barra: «Descargar».
  if (APP_STORE_URL) {
    document.querySelectorAll("[data-cta]").forEach((a) => {
      a.href = APP_STORE_URL;
      a.rel = "noopener";
      a.removeAttribute("role");
      a.removeAttribute("aria-disabled");
      a.removeAttribute("aria-label");
      a.removeAttribute("tabindex");
      const label = a.querySelector("span");
      const text = a.getAttribute("data-cta-label") || (a.querySelector("svg") ? "Descargar MikeVoice" : "Descargar");
      if (label) label.textContent = text; else a.textContent = text;
    });
    document.querySelectorAll("[data-cta-note]").forEach((n) => {
      n.textContent = "Empieza gratis · Para iPhone";
    });
  } else {
    document.querySelectorAll("[data-cta]").forEach((a) => {
      a.removeAttribute("href");
      a.setAttribute("role", "link");
      a.setAttribute("aria-disabled", "true");
      a.setAttribute("tabindex", "0");
    });
  }

  // --- Links legales ---
  document.querySelectorAll("[data-link]").forEach((a) => {
    const url = LINKS[a.dataset.link];
    if (url) { a.href = url; a.classList.remove("soon"); if (a.dataset.link === "terms") a.textContent = "Términos de uso"; }
  });

  // --- Demo «Resumen ↔ Transcripción» (nota de ejemplo «Pantalla de inicio») ---
  const segBtns = document.querySelectorAll(".seg-btn");
  const panels = document.querySelectorAll("[data-note-view] [data-panel]");
  segBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      segBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      panels.forEach((p) => { p.hidden = p.dataset.panel !== btn.dataset.view; });
    });
  });

  // --- Demo de velocidad (ejemplo: Manual de bienvenida.pdf, 12:00 a 1×) ---
  const BASE_SECONDS = 12 * 60;
  const fmt = (sec) => { const t = Math.round(sec); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
  const speedOut = document.querySelector("[data-speed-result] .total");
  const speeds = document.querySelectorAll(".speed");
  speeds.forEach((btn) => {
    btn.addEventListener("click", () => {
      const x = parseFloat(btn.dataset.speed);
      speeds.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      if (speedOut) speedOut.innerHTML = `<b>${fmt(BASE_SECONDS / x)}</b> a ${btn.textContent}`;
    });
  });

  // --- Entrada al hacer scroll (respeta prefers-reduced-motion vía CSS) ---
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  els.forEach((e) => io.observe(e));
})();
