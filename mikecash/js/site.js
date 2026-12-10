/* MikeCash · página pública v1. Sin trackers, sin dependencias. */

/* ===== CONFIGURACIÓN: lo único que hay que llenar antes de publicar ===== */
// TODO(App Store): URL real de la ficha, p. ej. "https://apps.apple.com/mx/app/mikecash/idXXXXXXXXXX".
// Mientras esté vacía, los botones se quedan como vienen en el HTML: «Muy pronto en el App Store», sin link.
const APP_STORE_URL = "";

// TODO(legal): URL publicada de los términos. Vacía = «Términos de uso (próximamente)», sin link.
// Privacidad y soporte ya son enlaces fijos en el HTML (/privacidad/ y /soporte/ del paraguas).
const LINKS = {
  terms: "",
};
/* ======================================================================= */

// La clase «js» la pone este archivo (no un script en línea): si el JS no carga, .reveal no oculta nada.
document.documentElement.classList.add("js");

(function () {
  // --- CTA ---
  // El HTML ya trae todos los [data-cta] desactivados (sin href, aria-disabled) con «Muy pronto en el App Store»
  // y las notas con «… · Estamos por publicarla», para que se lea igual sin JavaScript.
  // Con APP_STORE_URL, cada CTA recibe el link y su texto de acción:
  //   · data-cta-label (tarjetas de precio): ese texto, p. ej. «Probar Pro 1 mes»;
  //   · barra superior: «Descargar»; hero y cierre: «Descargar MikeCash».
  if (APP_STORE_URL) {
    document.querySelectorAll("[data-cta]").forEach((a) => {
      a.href = APP_STORE_URL;
      a.rel = "noopener";
      ["role", "aria-disabled", "tabindex", "aria-label"].forEach((k) => a.removeAttribute(k));
      const text = a.getAttribute("data-cta-label") || (a.closest(".nav") ? "Descargar" : "Descargar MikeCash");
      const label = a.querySelector("span");
      if (label) label.textContent = text; else a.textContent = text;
    });
    document.querySelectorAll("[data-cta-note]").forEach((n) => {
      n.textContent = "Empieza gratis · Para iPhone";
    });
  }

  // --- Links legales pendientes (hoy solo términos) ---
  document.querySelectorAll("[data-link]").forEach((el) => {
    const url = LINKS[el.dataset.link];
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.textContent = el.firstChild.textContent.trim();
    el.replaceWith(a);
  });

  // --- Demo «Qué tarjeta usar hoy» (hoy de ejemplo: lunes 7 dic 2026) ---
  const CARDS = {
    norte: { name: "Norte Platino", corte: "4 ene", pago: "25 ene", dias: 49,
             note: "Ojo: el 25 ene es para lo que compres hoy. El pago actual de Norte Platino sigue venciendo el 24 dic." },
    andes: { name: "Andes Oro", corte: "17 dic", pago: "6 ene", dias: 30,
             note: "Andes Oro corta pronto: lo que compres hoy se paga el 6 ene." },
    nova:  { name: "Nova Black", corte: "14 dic", pago: "4 ene", dias: 28,
             note: "Nova Black corta el 14 dic: lo que compres hoy se paga el 4 ene." },
  };
  const result = document.querySelector("[data-result]");
  const picks = document.querySelectorAll(".pick");
  const note = result && result.nextElementSibling;
  picks.forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = CARDS[btn.dataset.card];
      if (!c || !result) return;
      picks.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      result.innerHTML =
        `<div class="path"><span>Compras hoy, 7 dic</span><span class="arrow" aria-hidden="true">→</span>` +
        `<span>corte ${c.corte}</span><span class="arrow" aria-hidden="true">→</span><span>pagas el ${c.pago}</span></div>` +
        `<div class="total"><b>${c.dias} días</b> sin intereses${c.dias === 49 ? " · la mejor hoy" : ""}</div>`;
      if (note) note.textContent = c.note + " Fechas de ejemplo; MikeCash usa el corte y el plazo de pago de cada tarjeta tuya.";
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
