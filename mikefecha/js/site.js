/* MikeFecha · página pública v1. Sin trackers, sin dependencias. */
document.documentElement.classList.add("js");

/* ===== CONFIGURACIÓN: lo único que hay que llenar antes de publicar ===== */
// TODO(App Store): URL real de la ficha, p. ej. "https://apps.apple.com/mx/app/mikefecha/idXXXXXXXXXX".
// Mientras esté vacía, los botones se quedan como vienen en el HTML: «Muy pronto en el App Store», sin link.
const APP_STORE_URL = "";
const CTA_CON_LINK = "Descárgala en el App Store";
/* ======================================================================= */

// Fechas de la demo de Fecha libre. Cada una está calculada con el método de la app
// (Engine/DayEngine.swift) y tests/run.mjs la vuelve a comprobar contra el calendario.
// d = código de día: 0 domingo, 1 lunes … 6 sábado. Las líneas son las de FreeDateView.swift:24-26.
const FECHAS = [
  { t: "19 de enero de 2007", d: 5, l: ["mes 6 + día 19 + año 1 = 26 → residuo 5 → viernes", "Enero es 6: Reyes, 6 de enero", "2007: 7 + 1 = 8 → 1"] },
  { t: "4 de julio de 2026", d: 6, l: ["mes 5 + día 4 + año 4 = 13 → residuo 6 → sábado", "Julio es 5: JULIO tiene 5 letras, gemelo de abril", "2026: 26 + 6 = 32 → 4"] },
  { t: "16 de septiembre de 2010", d: 4, l: ["mes 4 + día 16 + año 5 = 25 → residuo 4 → jueves", "Septiembre es 4: VIVA, 4 letras", "2010: 10 + 2 = 12 → 5"] },
  { t: "2 de noviembre de 2061", d: 3, l: ["mes 2 + día 2 + año 6 = 10 → residuo 3 → miércoles", "Noviembre es 2: Día de Muertos, 2 de noviembre", "2061: 61 + 15 = 76 → 6"] },
  { t: "25 de diciembre de 2035", d: 2, l: ["mes 4 + día 25 + año 1 = 30 → residuo 2 → martes", "Diciembre es 4: PINO / NOEL, 4 letras, gemelo de septiembre", "2035: 35 + 8 = 43 → 1"] },
];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

(function () {
  // --- CTA: solo se activa cuando hay link real de App Store ---
  if (APP_STORE_URL) {
    document.querySelectorAll("[data-cta]").forEach((a) => {
      a.href = APP_STORE_URL;
      a.rel = "noopener";
      a.removeAttribute("role");
      a.removeAttribute("aria-disabled");
      a.removeAttribute("tabindex");
      const label = a.querySelector("span");
      if (label) label.textContent = CTA_CON_LINK;
    });
  } else {
    document.querySelectorAll("[data-cta]").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));
  }

  // --- Demo de Fecha libre ---
  const demo = document.querySelector("[data-demo]");
  if (demo) {
    const fechaEl = demo.querySelector("[data-fecha]");
    const sesionEl = demo.querySelector("[data-sesion]");
    const fb = demo.querySelector("[data-feedback]");
    const titulo = demo.querySelector("[data-titulo]");
    const lineas = demo.querySelectorAll("[data-linea]");
    const otra = demo.querySelector("[data-otra]");
    const botones = demo.querySelectorAll("[data-dia]");
    let idx = 0, n = 0, aciertos = 0;

    const pinta = (resp) => {
      const f = FECHAS[idx];
      fechaEl.textContent = f.t;
      sesionEl.textContent = n === 0 ? "Sesión nueva" : "Esta sesión: " + aciertos + " de " + n;
      botones.forEach((b) => {
        const k = Number(b.dataset.dia);
        b.classList.remove("correcto", "error", "resto");
        b.disabled = resp !== null;
        b.setAttribute("aria-pressed", String(resp !== null && k === resp));
        if (resp !== null) b.classList.add(k === f.d ? "correcto" : k === resp ? "error" : "resto");
      });
      if (resp === null) { fb.hidden = true; otra.hidden = true; return; }
      const bien = resp === f.d;
      fb.classList.toggle("bien", bien);
      fb.classList.toggle("mal", !bien);
      titulo.textContent = bien ? "¡Correcto! Cayó en " + DIAS[f.d] : "Cayó en " + DIAS[f.d] + ", no en " + DIAS[resp];
      lineas.forEach((el, i) => { el.textContent = f.l[i] || ""; });
      fb.hidden = false;
      otra.hidden = false;
    };

    botones.forEach((b) => b.addEventListener("click", () => {
      if (b.disabled) return;
      const k = Number(b.dataset.dia);
      n += 1;
      if (k === FECHAS[idx].d) aciertos += 1;
      pinta(k);
      otra.focus({ preventScroll: true });
    }));
    otra.addEventListener("click", () => {
      idx = (idx + 1) % FECHAS.length;
      pinta(null);
      botones[0].focus({ preventScroll: true });
    });
    pinta(null);
  }

  // --- Capturas: si existe el archivo en assets/img/, reemplaza el aviso «Captura pendiente» ---
  document.querySelectorAll("[data-captura]").forEach((fig) => {
    const src = fig.dataset.captura;
    const probe = new Image();
    probe.onload = () => {
      const img = document.createElement("img");
      img.src = src;
      img.alt = fig.dataset.alt || "";
      img.width = 1179;
      img.height = 2556;
      img.loading = "lazy";
      const ph = fig.querySelector(".pendiente");
      if (ph) ph.replaceWith(img); else fig.prepend(img);
      fig.classList.add("lista");
    };
    probe.src = src;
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
