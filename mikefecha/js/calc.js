/* MikeFecha · calculadora y práctica. Todo corre en el navegador: no envía ni guarda nada.
   Mismas reglas que Engine/DayEngine.swift de la app. */
const CODIGO_MES = [6, 2, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const PISTAS = ["Reyes, 6 de enero", "Candelaria, 2 de febrero", "gemelo de febrero (febrero normal tiene 28 días, 4 semanas exactas)", "ABRIL tiene 5 letras", "sin mayonesa, may-0", "SOL, 3 letras, entra el verano", "JULIO tiene 5 letras, gemelo de abril", "empieza con A, la primera letra", "VIVA, 4 letras", "TERROR, 6 letras, gemelo de enero", "Día de Muertos, 2 de noviembre", "PINO / NOEL, 4 letras, gemelo de septiembre"];
const NOMBRES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const esBisiesto = (a) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
const diasDelMes = (m, a) => (m === 2 ? (esBisiesto(a) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31);

/** Devuelve el desglose del método, o {error} cuando la app tampoco calcula esa fecha. */
const AJUSTE_SIGLO = { 17: 5, 18: 3, 19: 1, 20: 0, 21: 5 };
function calcular(a, m, d) {
  if (![a, m, d].every(Number.isInteger) || m < 1 || m > 12 || d < 1 || d > diasDelMes(m, a)) return { error: "fecha" };
  if (a < 1700 || a > 2199) return { error: "rango" };
  const ajusteSiglo = AJUSTE_SIGLO[Math.floor(a / 100)];
  const ajusteBisiesto = esBisiesto(a) && m <= 2 ? 1 : 0;
  const x = a % 100, cuarto = Math.floor(x / 4), suma = x + cuarto + ajusteSiglo, anio = suma % 7;
  const mes = CODIGO_MES[m - 1], total = mes + d + anio - ajusteBisiesto, residuo = ((total % 7) + 7) % 7;
  return { a, m, d, x, cuarto, suma, anio, mes, total, residuo, ajusteSiglo, ajusteBisiesto, dia: NOMBRES[residuo] };
}

const fechaLarga = (a, m, d) => d + " de " + MESES[m - 1] + " de " + a;
const pasos = (r) => {
  const lista = [
    "Código de " + MESES[r.m - 1] + ": " + r.mes + " (" + PISTAS[r.m - 1] + ").",
    "Código de " + r.a + ": " + r.x + " + " + r.cuarto + (r.ajusteSiglo ? " + " + r.ajusteSiglo + " (ajuste por siglo)" : "") + " = " + r.suma + "; " + r.suma + " entre 7 deja " + r.anio + ".",
    "Suma: mes " + r.mes + " + día " + r.d + " + año " + r.anio + (r.ajusteBisiesto ? " − 1 (enero/febrero de año bisiesto)" : "") + " = " + r.total + ".",
    r.total + " entre 7 deja " + r.residuo + ": " + r.dia + ".",
  ];
  return lista;
};
const ERRORES = {
  fecha: "Esa fecha no existe. Revisa el día, el mes y el año.",
  rango: "El método cubre los años 1700 a 2199.",
};

if (typeof document !== "undefined") (function () {
  const $ = (s) => document.querySelector(s);
  const form = $("[data-calc]");
  if (form) {
    const salida = $("[data-out]"), lista = $("[data-pasos]");
    const pinta = () => {
      const v = form.elements.fecha.value.split("-").map(Number);
      lista.textContent = "";
      if (v.length !== 3 || !v[0]) { salida.textContent = "Elige una fecha."; return; }
      const r = calcular(v[0], v[1], v[2]);
      if (r.error) { salida.textContent = ERRORES[r.error]; return; }
      salida.textContent = "El " + fechaLarga(r.a, r.m, r.d) + " es " + r.dia + ".";
      pasos(r).forEach((t) => { const li = document.createElement("li"); li.textContent = t; lista.appendChild(li); });
    };
    form.addEventListener("input", pinta);
    form.addEventListener("submit", (e) => { e.preventDefault(); pinta(); });
    pinta();
  }

  const juego = $("[data-practica]");
  if (juego) {
    const fechaEl = juego.querySelector("[data-fecha]"), resp = juego.querySelector("[data-respuesta]");
    const marcador = juego.querySelector("[data-marcador]"), otra = juego.querySelector("[data-otra]");
    const botones = juego.querySelectorAll("[data-dia]");
    let actual, total = 0, bien = 0;
    const azar = (n) => Math.floor(Math.random() * n);
    const nueva = () => {
      let r;
      do { const a = 1700 + azar(500), m = 1 + azar(12); r = calcular(a, m, 1 + azar(diasDelMes(m, a))); } while (r.error);
      actual = r;
      fechaEl.textContent = fechaLarga(r.a, r.m, r.d);
      resp.textContent = "";
      otra.hidden = true;
      botones.forEach((b) => { b.disabled = false; b.classList.remove("correcto", "error"); });
    };
    botones.forEach((b) => b.addEventListener("click", () => {
      const k = Number(b.dataset.dia), ok = k === actual.residuo;
      total += 1; if (ok) bien += 1;
      botones.forEach((o) => { o.disabled = true; if (Number(o.dataset.dia) === actual.residuo) o.classList.add("correcto"); });
      if (!ok) b.classList.add("error");
      resp.textContent = (ok ? "¡Correcto! " : "Era " + actual.dia + ", no " + NOMBRES[k] + ". ") + pasos(actual).join(" ");
      marcador.textContent = "Llevas " + bien + " de " + total + ".";
      otra.hidden = false;
      otra.focus({ preventScroll: true });
    }));
    otra.addEventListener("click", () => { nueva(); botones[0].focus({ preventScroll: true }); });
    nueva();
  }
})();

if (typeof module !== "undefined") module.exports = { calcular, pasos, fechaLarga, CODIGO_MES, PISTAS, MESES };
