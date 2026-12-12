/* Calculadora de MikeFrames: cuántos cuadros salen de un video y cuánto ocupan.
   Repite las reglas de la app (Core/FramePlan.swift). Todo corre en el navegador: no envía ni guarda nada. */
(function (root) {
  const PRESETS = [1, 2, 5, 10, 25], MIN = 0.1, MUCHOS = 150, TOPE = 1200, GRATIS = 30;
  const MAX_SEG = 24 * 3600;
  // KB por cuadro (imagen hasta 1920 px + miniatura), medidos con los ajustes JPEG de la app.
  const PESOS = { graficos: 40, pantalla: 250, detalle: 770 };

  const cuadros = (dur, int) => {
    const r = dur / int, e = Math.round(r);
    return Math.max(1, Math.abs(r - e) < 1e-6 ? e : Math.ceil(r));
  };
  const sugerido = (dur) => PRESETS.find((p) => cuadros(dur, p) <= MUCHOS) ?? Math.ceil(dur / MUCHOS);
  const num = (v) => { const t = String(v ?? "").trim().replace(",", "."); return t === "" ? null : Number(t); };

  function calcular({ minutos = "", segundos = "", intervalo = "", contenido = "pantalla", video = "" }) {
    const m = num(minutos), s = num(segundos), i = num(intervalo), v = num(video);
    if (m === null && s === null) return { error: "Escribe cuánto dura tu video." };
    const dur = (m ?? 0) * 60 + (s ?? 0);
    if (!Number.isFinite(dur) || (m ?? 0) < 0 || (s ?? 0) < 0 || dur <= 0 || dur > MAX_SEG) return { error: "La duración debe ser mayor que cero y de máximo 24 horas." };
    if (i === null || !Number.isFinite(i)) return { error: "Escribe cada cuántos segundos quieres un cuadro." };
    if (i < MIN) return { error: "El intervalo mínimo en MikeFrames es de 0.1 segundos." };
    if (v !== null && (!Number.isFinite(v) || v < 0 || v > 1e6)) return { error: "El peso del video debe ser un número de MB, de 0 en adelante." };
    const n = cuadros(dur, i), sug = sugerido(dur);
    const fotosMB = (n * (PESOS[contenido] ?? PESOS.pantalla)) / 1000;
    const permitido = PRESETS.includes(i) || Math.abs(i - sug) < 1e-4;
    return {
      cuadros: n, sugerido: sug, bloqueado: n > TOPE, muchos: n > MUCHOS, soloUno: i >= dur,
      gratis: n <= GRATIS && permitido, intervaloGratis: permitido,
      fotosMB, totalMB: fotosMB + (v ?? 0), videoMB: v,
    };
  }

  const tam = (mb) => (mb >= 1000 ? (mb / 1000).toFixed(1) + " GB" : mb >= 10 ? Math.round(mb) + " MB" : mb.toFixed(1) + " MB");

  function frase(r) {
    if (r.error) return r.error;
    const cuantos = r.cuadros === 1 ? "Saldrá 1 cuadro" : (r.bloqueado ? "Saldrían " : "Saldrán ") + r.cuadros + " cuadros";
    if (r.bloqueado) return cuantos + ", más del máximo de 1,200 de la app. Con " + r.sugerido + " s entre cuadros sí se puede.";
    let t = cuantos + " y ocuparán cerca de " + tam(r.fotosMB);
    t += r.videoMB === null ? ", más el peso del video, que la app copia." : " (" + tam(r.totalMB) + " con la copia del video).";
    if (r.muchos) t += " Son muchos para revisar: prueba cada " + r.sugerido + " s.";
    else if (r.soloUno) t += " El intervalo es más largo que el video.";
    if (r.gratis) t += " Cabe en el plan Gratis.";
    else if (r.cuadros > GRATIS) t += " Pasa de los 30 cuadros del plan Gratis.";
    else t += " Ese intervalo a tu medida es del desbloqueo.";
    return t;
  }

  root.MikeFramesCalc = { calcular, frase, cuadros, sugerido, tam };

  if (!root.document) return;
  const form = root.document.querySelector("[data-calc]");
  if (!form) return;
  const salida = form.querySelector("[data-out]");
  const pintar = () => { salida.textContent = frase(calcular(Object.fromEntries(new root.FormData(form)))); };
  form.addEventListener("input", pintar);
  form.addEventListener("submit", (e) => e.preventDefault());
  pintar();
})(typeof window !== "undefined" ? window : globalThis);
