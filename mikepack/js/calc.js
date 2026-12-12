/* Calculadora de MikePack: cuánto dura un pack, cuánto falta y cuánto te ahorras.
   Todo se calcula en el navegador: no envía ni guarda nada. */
(function (root) {
  const MAX = 100000; // minutos

  // Devuelve { error } o { escuchaSeg, restanteSeg, ahorroSeg } (ahorroSeg es null sin duración original).
  function calcular({ original = "", pack = "", escuchado = "", velocidad = 1 }) {
    const num = (v) => { const t = String(v).trim().replace(",", "."); return t === "" ? null : Number(t); };
    const p = num(pack), o = num(original), h = num(escuchado) ?? 0, v = Number(velocidad);
    if (p === null) return { error: "Escribe cuántos minutos dura tu pack." };
    if (!Number.isFinite(p) || p <= 0 || p > MAX) return { error: "La duración del pack debe ser un número entre 1 y " + MAX + " minutos." };
    if (!Number.isFinite(h) || h < 0 || h > p) return { error: "Lo ya escuchado debe estar entre 0 y la duración del pack." };
    if (o !== null && (!Number.isFinite(o) || o <= 0 || o > MAX)) return { error: "La duración original debe ser un número entre 1 y " + MAX + " minutos." };
    if (!Number.isFinite(v) || v <= 0) return { error: "Elige una velocidad." };
    const escuchaSeg = Math.round((p * 60) / v);
    return {
      escuchaSeg,
      restanteSeg: Math.round(((p - h) * 60) / v),
      ahorroSeg: o === null ? null : Math.round(o * 60) - escuchaSeg,
    };
  }

  function duracion(seg) {
    const s = Math.abs(Math.round(seg)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return [h && h + " h", m && m + " min", (r || (!h && !m)) && r + " s"].filter(Boolean).join(" ");
  }

  function frase(res) {
    if (res.error) return res.error;
    let t = "El pack completo te toma " + duracion(res.escuchaSeg) + " y te faltan " + duracion(res.restanteSeg) + ".";
    if (res.ahorroSeg > 0) t += " Frente a ver el original completo a 1×, son " + duracion(res.ahorroSeg) + " menos.";
    else if (res.ahorroSeg === 0) t += " Es lo mismo que dura el original.";
    else if (res.ahorroSeg < 0) t += " Es " + duracion(res.ahorroSeg) + " más que el original.";
    return t;
  }

  root.MikePackCalc = { calcular, duracion, frase };

  if (!root.document) return;
  const form = root.document.querySelector("[data-calc]");
  if (!form) return;
  const salida = form.querySelector("[data-out]");
  const pintar = () => { salida.textContent = frase(calcular(Object.fromEntries(new root.FormData(form)))); };
  form.addEventListener("input", pintar);
  form.addEventListener("submit", (e) => e.preventDefault());
  pintar();
})(typeof window !== "undefined" ? window : globalThis);
