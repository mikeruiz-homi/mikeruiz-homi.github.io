/* Herramienta «¿Se guarda y lo puedo pegar?». Lógica pura con las reglas de la app.
   Fuentes: MikeClipboardiOSApp.swift (captura al abrir), KeyboardRootView.swift (captura al aparecer el teclado),
   KeyboardViewController.swift (el teclado solo existe con Pro), PricingConfig.swift (límites y precios). */
const LIMITES = { historialGratis: 10, tablerosGratis: 3, fijadosGratis: 10 };
const PRECIOS = { compromiso: 39, anual: 349, sinCompromiso: 49, lifetime: 799 };

// como: "abrir" | "boton" | "teclado" | "atajo" | "nada"
function evaluar({ pro, como, capturaAlAbrir = true, accesoTotal = false, tipo = "texto" }) {
  let guardado = false, motivo = "";
  if (como === "abrir") {
    guardado = capturaAlAbrir;
    motivo = guardado ? "La app lo captura al abrirse." : "Con la captura al abrir apagada, toca Capturar dentro de la app.";
  } else if (como === "boton") {
    guardado = true; motivo = "Capturar guarda lo que está en el portapapeles.";
  } else if (como === "teclado") {
    guardado = pro && accesoTotal;
    motivo = !pro ? "El teclado es parte de Pro." : accesoTotal ? "Al aparecer el teclado, lo nuevo entra a tu historial." : "Sin Acceso total el teclado no puede leer el portapapeles.";
  } else if (como === "atajo") {
    guardado = pro && tipo === "texto";
    motivo = !pro ? "Los atajos son parte de Pro." : tipo === "texto" ? "El atajo «Guardar en MikeClipboard» guarda el texto que le das." : "El atajo solo guarda texto.";
  } else {
    motivo = "iOS no deja leer el portapapeles en segundo plano: si no abres la app ni el teclado, no se guarda.";
  }
  let teclado;
  if (!pro) teclado = "No: el teclado es parte de Pro. Puedes copiarlo otra vez desde la app.";
  else if (!accesoTotal) teclado = "Solo tus textos fijados. Para ver el historial, activa Acceso total.";
  else if (tipo === "imagen") teclado = "El teclado no inserta imágenes: la copia para que tú la pegues.";
  else teclado = "Sí, con un toque desde el teclado.";
  return { guardado, motivo, teclado: guardado ? teclado : "Primero tiene que guardarse." };
}

// Días (o fracción) que cubren los últimos 10 del plan Gratis.
function cobertura(copiasPorDia) {
  const n = Math.max(1, Math.min(500, Math.round(Number(copiasPorDia) || 1)));
  const dias = LIMITES.historialGratis / n;
  if (dias >= 1) return { n, texto: `alrededor de ${Math.floor(dias)} ${Math.floor(dias) === 1 ? "día" : "días"}` };
  const horas = Math.max(1, Math.round(dias * 24));
  return { n, texto: `unas ${horas} ${horas === 1 ? "hora" : "horas"}` };
}

if (typeof module !== "undefined") module.exports = { evaluar, cobertura, LIMITES, PRECIOS };

if (typeof document !== "undefined") {
  const f = document.querySelector("[data-herramienta]");
  if (f) {
    const q = (s) => f.querySelector(s);
    const pintar = () => {
      const pro = q("[name=plan]").value === "pro";
      const r = evaluar({ pro, como: q("[name=como]").value, tipo: q("[name=tipo]").value,
        capturaAlAbrir: q("[name=captura]").checked, accesoTotal: q("[name=acceso]").checked });
      q("[data-guardado]").textContent = r.guardado ? "Sí se guarda" : "No se guarda";
      q("[data-guardado]").dataset.ok = r.guardado;
      q("[data-motivo]").textContent = r.motivo;
      q("[data-teclado-res]").textContent = r.teclado;
      const c = cobertura(q("[name=copias]").value);
      q("[data-cobertura]").textContent = pro ? "Con Pro el historial no tiene límite de elementos."
        : `Copiando ${c.n} veces al día, los últimos 10 visibles cubren ${c.texto}. Lo anterior no se borra: vuelve a verse con Pro.`;
    };
    f.addEventListener("input", pintar);
    f.addEventListener("submit", (e) => e.preventDefault());
    f.hidden = false;
    pintar();
  }
}
