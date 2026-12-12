/* Selector de juego. Todo ocurre en el navegador: no envía, no guarda y no pide datos.
   Misma regla que tools/generar_paginas.py y core/progreso.js: niveles hasta la edad del niño y «un paso más» (+1). */
(function () {
  const D = window.EKA_SELECTOR;
  const form = document.querySelector("[data-selector]");
  if (!D || !form) return;
  const salida = document.querySelector("[data-resultado]");
  const resumen = document.querySelector("[data-resumen]");
  const nodo = (tag, texto) => { const n = document.createElement(tag); if (texto) n.textContent = texto; return n; };

  function pintar() {
    const edad = Number(form.edad.value), mundo = form.mundo.value, idioma = form.idioma.value, objetivo = form.objetivo.value;
    const tag = D.idiomas.find((l) => l.id === idioma).tag;
    const nombrar = (destino, x) => {
      if (idioma === "es") return destino.append(x.nombre.es);
      const s = nodo("span", x.nombre[idioma]); s.lang = tag; destino.append(s, ` (${x.nombre.es})`);
    };
    const linea = (titulo, niveles) => {
      const p = nodo("p"); p.append(nodo("b", titulo), " ");
      niveles.forEach((n, i) => { if (i) p.append(", "); nombrar(p, n); });
      p.append("."); return p;
    };
    const cartas = [];
    for (const j of D.juegos) {
      if (objetivo !== "todos" && j.id !== objetivo) continue;
      const niv = j.niveles.filter((n) => !n.solo || n.solo === mundo);
      const ya = niv.filter((n) => n.edad <= edad), paso = niv.filter((n) => n.edad === edad + 1);
      if (!ya.length && !paso.length) continue;
      const a = nodo("article"); a.className = "ficha";
      const h = nodo("h3"); nombrar(h, j);
      a.append(h, nodo("p", `Con ${j.anfitrion}. ${j.habilidad}.`));
      if (ya.length) a.append(linea("Para su edad:", ya));
      if (paso.length) a.append(linea("Un paso más:", paso));
      cartas.push(a);
    }
    if (!cartas.length) {
      const j = D.juegos.find((x) => x.id === objetivo);
      const niv = j.niveles.filter((n) => !n.solo || n.solo === mundo);
      const a = nodo("article"); a.className = "ficha";
      a.append(nodo("h3", "Todavía no con esta combinación"), nodo("p", niv.length
        ? `«${j.nombre.es}» empieza a los ${Math.min(...niv.map((n) => n.edad))} años. Prueba otro objetivo o elige «Ver todos».`
        : `«${j.nombre.es}» solo está en Países y Estados de México. Cambia de mundo o de objetivo.`));
      salida.replaceChildren(a);
    } else salida.replaceChildren(...cartas);
    const m = D.mundos.find((x) => x.id === mundo).nombre, l = D.idiomas.find((x) => x.id === idioma).nombre;
    const n = cartas.length;
    resumen.textContent = `${edad} años · ${m} · ${l}: ${n} ${n === 1 ? "juego" : "juegos"}.`;
  }
  form.addEventListener("change", pintar);
  form.addEventListener("submit", (e) => e.preventDefault());
  pintar();
})();
