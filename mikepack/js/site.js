/* MikePack · página pública v1. Sin trackers, sin dependencias. */

/* ===== CONFIGURACIÓN: lo único que hay que llenar antes de publicar ===== */
// TODO(App Store): URL real de la ficha, p. ej. "https://apps.apple.com/mx/app/mikepack/idXXXXXXXXXX".
// Mientras esté vacía, los botones dicen «Muy pronto en el App Store» y no llevan a ningún lado.
const APP_STORE_URL = "";

// TODO(legal): URL publicada de términos. Vacía = «Términos (próximamente)», sin link.
// Privacidad y soporte viven en el paraguas (appsmike.com) y ya van con su href en el HTML.
const LINKS = {
  privacy: "/privacidad/",
  terms: "",
  support: "/soporte/",
};
/* ======================================================================= */

// Marca que hay JS: activa las animaciones «reveal». Sin JS, todo se ve.
document.documentElement.classList.add("js");

(function () {
  // --- CTA ---
  // El HTML ya trae los CTA desactivados («Muy pronto en el App Store», sin href) para quien no ejecuta JS.
  // Con APP_STORE_URL: se activan con href y su texto de intención (data-cta-label, o «Descargar» en la barra).
  // Sin APP_STORE_URL quedan desactivados (aria-disabled) y:
  //   · dentro de una tarjeta de plan (.plan): «Muy pronto» (corto, para no desbordar la tarjeta a 390 px);
  //     su nombre accesible conserva la intención: «<data-cta-label> · Muy pronto en el App Store».
  //   · fuera de tarjetas, con data-cta-label (hero y cierre): «Muy pronto en el App Store».
  //   · sin data-cta-label (botón chico de la barra): «Muy pronto».
  const SOON_LONG = "Muy pronto en el App Store";
  const SOON_SHORT = "Muy pronto";
  document.querySelectorAll("[data-cta]").forEach((a) => {
    const intent = a.getAttribute("data-cta-label");
    const label = intent ? a.querySelector("span") || a : a; // la barra no lleva intención: se reescribe completo
    if (APP_STORE_URL) {
      a.href = APP_STORE_URL;
      a.rel = "noopener";
      ["role", "aria-disabled", "aria-label", "tabindex"].forEach((n) => a.removeAttribute(n));
      label.textContent = intent || "Descargar";
      return;
    }
    a.removeAttribute("href");
    a.setAttribute("role", "link");
    a.setAttribute("aria-disabled", "true");
    a.setAttribute("tabindex", "0");
    if (a.closest(".plan")) {
      label.textContent = SOON_SHORT;
      if (intent) a.setAttribute("aria-label", intent + " · " + SOON_LONG);
    } else label.textContent = intent ? SOON_LONG : SOON_SHORT;
  });
  document.querySelectorAll("[data-cta-note]").forEach((n) => {
    n.textContent = "Empieza gratis · Para iPhone" + (APP_STORE_URL ? "" : " · Estamos por publicarla");
  });

  // --- Links legales ---
  document.querySelectorAll("[data-link]").forEach((a) => {
    const url = LINKS[a.dataset.link];
    if (url) {
      a.href = url;
      if (a.dataset.label) a.textContent = a.dataset.label;
    }
  });

  // --- Demo de velocidad: capítulo de ejemplo de 30 minutos ---
  const result = document.querySelector("[data-result]");
  const rates = document.querySelectorAll(".rate");
  rates.forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = Number(btn.dataset.rate);
      rates.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      result.innerHTML = `<div class="total"><b>${Math.round(30 / r)} min</b></div><p class="muted">para un capítulo de 30 minutos a ${btn.dataset.rate}×</p>`;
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
