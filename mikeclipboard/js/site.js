/* MikeClipboard · página pública v1. Sin trackers, sin dependencias. */
document.documentElement.classList.add("js");

/* ===== CONFIGURACIÓN: lo único que hay que llenar antes de publicar ===== */
// TODO(App Store): URL real de la ficha, p. ej. "https://apps.apple.com/mx/app/mikeclipboard/idXXXXXXXXXX".
// Mientras esté vacía, los botones se quedan como vienen en el HTML: «Muy pronto en el App Store», sin link.
const APP_STORE_URL = "";
const CTA_CON_LINK = "Descárgala en el App Store";
/* ======================================================================= */

// Pestañas del teclado de la demo (KeyboardRootView.swift:145-148). Los textos son de ejemplo.
// tests/run.mjs comprueba que la pestaña Historial del HTML sea la primera de esta lista.
const TECLADO = {
  historial: [
    { t: "Nos vemos el jueves a las 4 pm en la sala 2." },
    { t: "https://ejemplo.com/menu-del-dia" },
    { t: "Número de pedido: 48213" },
  ],
  tableros: [
    { t: "Gracias por escribir, te respondo en un momento.", s: "Respuestas rápidas" },
    { t: "Calle Ejemplo 123, Col. Centro", s: "Direcciones" },
  ],
  fijados: [
    { t: "Buen día, con gusto te ayudo." },
    { t: "Mi correo: nombre@ejemplo.com" },
    { t: "Quedo atento a tus comentarios." },
  ],
  atajos: [
    { t: "Nueva nota", atajo: true },
    { t: "Enviar mi ubicación", atajo: true },
  ],
};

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

  // --- Demo del historial: filtros por tipo (ClipTypeFilter, SyncModels.swift:218-225) ---
  const hist = document.querySelector("[data-historial]");
  if (hist) {
    const botones = hist.querySelectorAll("[data-filtro]");
    const items = hist.querySelectorAll("[data-tipo]");
    const vacio = hist.querySelector("[data-vacio]");
    botones.forEach((b) => b.addEventListener("click", () => {
      const f = b.dataset.filtro;
      botones.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      let n = 0;
      items.forEach((li) => { const ver = f === "todo" || li.dataset.tipo === f; li.hidden = !ver; if (ver) n += 1; });
      if (vacio) vacio.hidden = n > 0;
    }));
  }

  // --- Demo del teclado: pestañas y pegado en el campo ---
  const kb = document.querySelector("[data-teclado]");
  if (kb) {
    const campo = kb.querySelector("[data-campo]");
    const lista = kb.querySelector("[data-lista]");
    const aviso = kb.querySelector("[data-aviso]");
    const vaciar = kb.querySelector("[data-vaciar]");
    const tabs = kb.querySelectorAll("[data-tab]");
    const PLACEHOLDER = campo.textContent;
    let contenido = "";
    const pintaCampo = () => {
      campo.textContent = contenido || PLACEHOLDER;
      campo.classList.toggle("vacio", !contenido);
      vaciar.hidden = !contenido;
    };
    const pinta = (tab) => {
      lista.replaceChildren();
      TECLADO[tab].forEach((it) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "kb-key";
        b.textContent = it.t;
        if (it.s) { const sm = document.createElement("small"); sm.textContent = it.s; b.append(sm); }
        b.addEventListener("click", () => {
          if (it.atajo) { aviso.textContent = "En la app, esto abre el atajo «" + it.t + "» en la app Atajos."; return; }
          contenido += it.t + "\n"; // Enter al final al pegar: SaltoAlPegar.swift:12-17
          aviso.textContent = "Pegado";
          pintaCampo();
        });
        lista.append(b);
      });
    };
    tabs.forEach((t) => t.addEventListener("click", () => {
      tabs.forEach((x) => x.setAttribute("aria-pressed", String(x === t)));
      aviso.textContent = "";
      pinta(t.dataset.tab);
    }));
    vaciar.addEventListener("click", () => { contenido = ""; aviso.textContent = ""; pintaCampo(); });
    pinta("historial");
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
