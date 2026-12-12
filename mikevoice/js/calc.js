/* Calculadora de tiempo de lectura, escucha y transcripción. Todo corre en el navegador: no envía ni guarda nada. */
(function (root) {
  "use strict";

  const LIMITS = { words: [1, 500000], minutes: [0.1, 600], wpm: [60, 400] };

  const inRange = (v, [min, max]) => Number.isFinite(v) && v >= min && v <= max;

  function countWords(text) {
    const m = String(text || "").trim().match(/\S+/g);
    return m ? m.length : 0;
  }

  // Segundos que toma un texto a cierto ritmo (palabras por minuto) y multiplicador.
  function seconds(words, wpm, speed) {
    return (words / (wpm * speed)) * 60;
  }

  // Palabras aproximadas que salen al transcribir minutos de habla.
  function transcriptWords(minutes, wpm) {
    return Math.round(minutes * wpm);
  }

  function duration(totalSeconds) {
    const t = Math.round(totalSeconds);
    if (t < 60) return t + " s";
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    if (h) return h + " h " + m + " min";
    return s ? m + " min " + s + " s" : m + " min";
  }

  const api = { LIMITS, inRange, countWords, seconds, transcriptWords, duration };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MikeVoiceCalc = api;

  if (typeof document === "undefined") return;

  const num = (el) => parseFloat(String(el.value).replace(",", "."));
  const fmtN = (n) => n.toLocaleString("es-MX");

  const read = document.querySelector("[data-calc=lectura]");
  if (read) {
    const words = read.querySelector("[name=palabras]");
    const text = read.querySelector("[name=texto]");
    const speed = read.querySelector("[name=velocidad]");
    const voice = read.querySelector("[name=ritmo]");
    const silent = read.querySelector("[name=lectura]");
    const out = read.querySelector("[data-out]");
    const run = () => {
      const w = num(words), v = num(voice), r = num(silent), x = num(speed);
      if (!words.value.trim()) { out.textContent = "Escribe cuántas palabras tiene tu texto, o pégalo arriba."; return; }
      if (!inRange(w, LIMITS.words)) { out.textContent = "Las palabras deben ser un número entre 1 y 500,000."; return; }
      if (!inRange(v, LIMITS.wpm) || !inRange(r, LIMITS.wpm)) { out.textContent = "Los ritmos deben estar entre 60 y 400 palabras por minuto."; return; }
      const listen = seconds(w, v, x), eyes = seconds(w, r, 1);
      out.innerHTML = "<span class=\"big\">" + duration(listen) + "</span> escuchando a " + speed.value + "×" +
        "<br>" + duration(eyes) + " leyendo en silencio · " + fmtN(Math.round(w)) + " palabras";
    };
    text.addEventListener("input", () => {
      const n = countWords(text.value);
      words.value = n ? String(n) : "";
      run();
    });
    [words, speed, voice, silent].forEach((el) => el.addEventListener("input", run));
    read.addEventListener("submit", (e) => { e.preventDefault(); run(); });
    run();
  }

  const talk = document.querySelector("[data-calc=transcripcion]");
  if (talk) {
    const minutes = talk.querySelector("[name=minutos]");
    const pace = talk.querySelector("[name=habla]");
    const out = talk.querySelector("[data-out]");
    const run = () => {
      const m = num(minutes), p = num(pace);
      if (!minutes.value.trim()) { out.textContent = "Escribe cuántos minutos vas a hablar."; return; }
      if (!inRange(m, LIMITS.minutes)) { out.textContent = "Los minutos deben estar entre 0.1 y 600."; return; }
      if (!inRange(p, LIMITS.wpm)) { out.textContent = "El ritmo debe estar entre 60 y 400 palabras por minuto."; return; }
      out.innerHTML = "<span class=\"big\">≈ " + fmtN(transcriptWords(m, p)) + " palabras</span> de texto transcrito";
    };
    [minutes, pace].forEach((el) => el.addEventListener("input", run));
    talk.addEventListener("submit", (e) => { e.preventDefault(); run(); });
    run();
  }
})(typeof window !== "undefined" ? window : globalThis);
