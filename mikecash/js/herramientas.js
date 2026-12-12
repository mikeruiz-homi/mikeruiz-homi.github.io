/* MikeCash · interfaz de las calculadoras. Todo ocurre en el navegador:
   no hay peticiones de red, no se guarda nada (ni cookies ni almacenamiento) y la URL nunca lleva tus datos. */
(function () {
  "use strict";
  const C = window.MCCalc;
  if (!C) return;
  document.documentElement.classList.add("js");

  let serie = 0;
  const el = (tag, attrs = {}, hijos = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "texto") n.textContent = v; else n.setAttribute(k, v === true ? "" : v);
    }
    for (const h of [].concat(hijos)) if (h) n.append(h);
    return n;
  };
  function campo(etiqueta, { nombre, tipo = "text", modo, valor = "", ayuda, ...resto }) {
    const id = `h${++serie}`;
    const input = el("input", { id, name: nombre, type: tipo, inputmode: modo, value: valor, autocomplete: "off", "aria-describedby": ayuda ? `${id}-a` : null, ...resto });
    return el("div", { class: "h-campo" }, [el("label", { for: id, texto: etiqueta }), input,
      ayuda ? el("span", { class: "h-ayuda", id: `${id}-a`, texto: ayuda }) : null]);
  }
  const dineroCampo = (etiqueta, nombre, valor, ayuda) => campo(etiqueta, { nombre, modo: "decimal", valor, ayuda, placeholder: "0.00" });
  const diaCampo = (etiqueta, nombre, valor) => campo(etiqueta, { nombre, modo: "numeric", valor, placeholder: "1 a 31" });

  /* «$8,450.50», «8450,5» → número. Vacío → null. Texto no válido → NaN. */
  function num(v) {
    let s = String(v ?? "").trim().replace(/[$\s%]/g, "");
    if (!s) return null;
    s = /,\d{1,2}$/.test(s) && !s.includes(".") ? s.replace(",", ".") : s.replace(/,/g, "");
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }
  function lector(form) {
    const errores = [];
    return {
      errores,
      leer(nombre, etiqueta, { requerido = false, min = 0, max = 1e9, entero = false } = {}) {
        const input = form.elements[nombre];
        const v = num(input.value);
        let msg = "";
        if (v === null) { if (requerido) msg = `Escribe ${etiqueta}.`; }
        else if (Number.isNaN(v)) msg = `Revisa ${etiqueta}: solo números.`;
        else if (v < min || v > max) msg = `${etiqueta[0].toUpperCase()}${etiqueta.slice(1)} debe estar entre ${min} y ${max.toLocaleString("es-MX")}.`;
        else if (entero && !Number.isInteger(v)) msg = `${etiqueta[0].toUpperCase()}${etiqueta.slice(1)} debe ser un número entero.`;
        input.setAttribute("aria-invalid", msg ? "true" : "false");
        if (msg) errores.push({ input, msg });
        return msg ? null : v;
      },
    };
  }
  const dato = (k, v, extra) => el("div", { class: "h-dato" + (extra ? " " + extra : "") }, [el("span", { class: "k", texto: k }), el("span", { class: "v", texto: v })]);
  function tabla(titulo, cabeceras, filas) {
    return el("div", { class: "tabla-desliza", tabindex: "0", role: "group", "aria-label": titulo }, el("table", { class: "t-mc" }, [
      el("caption", { texto: titulo }),
      el("thead", {}, el("tr", {}, cabeceras.map((c) => el("th", { scope: "col", texto: c })))),
      el("tbody", {}, filas.map((f) => el("tr", {}, f.map((c, i) => el(i ? "td" : "th", { scope: i ? null : "row", "data-k": cabeceras[i], texto: c }))))),
    ]));
  }

  // ---------- Las cinco herramientas ----------
  const HERRAMIENTAS = {
    dias: {
      campos(form) {
        const lista = el("div", { class: "h-lista" });
        const agrega = el("button", { type: "button", class: "btn btn-secondary", texto: "Agregar otra tarjeta" });
        const pon = (v = {}) => {
          const i = lista.children.length + 1;
          const fs = el("fieldset", { class: "h-grupo" }, [el("legend", { texto: `Tarjeta ${i}` }),
            el("div", { class: "h-rejilla" }, [
              campo("Nombre (opcional)", { nombre: `nombre${i}`, valor: v.nombre || "", maxlength: 30 }),
              diaCampo("Día de corte", `corte${i}`, v.corte || ""),
              diaCampo("Día límite de pago", `pago${i}`, v.pago || ""),
              dineroCampo("Saldo usado (opcional)", `saldo${i}`, ""),
              dineroCampo("Límite de crédito (opcional)", `limite${i}`, ""),
            ])]);
          lista.append(fs);
          agrega.hidden = lista.children.length >= 5;
        };
        pon({ nombre: "Tarjeta A", corte: 4, pago: 24 });
        pon({ nombre: "Tarjeta B", corte: 17, pago: 6 });
        agrega.addEventListener("click", () => { pon(); lista.lastElementChild.querySelector("input").focus(); });
        form.append(campo("Fecha de la compra", { nombre: "compra", tipo: "date", valor: hoyISO() }), lista, agrega,
          el("label", { class: "h-check" }, [el("input", { type: "checkbox", name: "finde" }), el("span", { texto: "Si el límite cae en sábado o domingo, pasarlo al lunes" })]));
      },
      calcula(form) {
        const L = lector(form);
        const compra = C.deISO(form.elements.compra.value);
        if (!compra) L.errores.push({ input: form.elements.compra, msg: "Elige la fecha de la compra." });
        const tarjetas = [];
        form.querySelectorAll("fieldset.h-grupo").forEach((_, k) => {
          const i = k + 1;
          const vacia = !form.elements[`corte${i}`].value.trim() && !form.elements[`pago${i}`].value.trim();
          if (vacia) return;
          const corte = L.leer(`corte${i}`, `el día de corte de la tarjeta ${i}`, { requerido: true, min: 1, max: 31, entero: true });
          const pago = L.leer(`pago${i}`, `el día límite de la tarjeta ${i}`, { requerido: true, min: 1, max: 31, entero: true });
          const saldo = L.leer(`saldo${i}`, `el saldo de la tarjeta ${i}`);
          const limite = L.leer(`limite${i}`, `el límite de la tarjeta ${i}`);
          tarjetas.push({ nombre: form.elements[`nombre${i}`].value.trim() || `Tarjeta ${i}`, corte, pago, saldo, limite });
        });
        if (L.errores.length) return { errores: L.errores };
        if (!tarjetas.length) return { vacio: "Escribe el día de corte y el día límite de al menos una tarjeta." };
        const r = C.rankear(tarjetas, compra, form.elements.finde.checked);
        const g = r[0], empate = r.filter((x) => x.lugar === 1);
        const titular = empate.length > 1 ? `Empate: ${empate.map((x) => x.nombre).join(" y ")}` : g.nombre;
        const porque = `${g.dias} días: la compra del ${C.fecha(compra)} entra al corte del ${C.fecha(g.corte)} y se paga a más tardar el ${C.fecha(g.limite)}.`;
        const notas = [];
        if (r.some((x) => x.sinLinea)) notas.push("Las tarjetas sin línea disponible quedan al final.");
        if (r.some((x) => x.esDiaDeCorte)) notas.push("Compraste el día de corte: aquí se cuenta dentro de ese corte. Confirma la fecha en que tu banco la registra.");
        notas.push("Verifica la fecha exacta en tu estado de cuenta. Más días no siempre es la mejor opción si hay saldo revolvente, anualidad, promociones o recompensas.");
        return {
          texto: `Mejor opción: ${titular}. ${porque}`,
          nodos: [dato(empate.length > 1 ? "Empate en días" : "Conviene usar", titular, "destacado"),
            el("p", { texto: porque }),
            tabla("Orden de tus tarjetas", ["Tarjeta", "Lugar", "Días", "Corte", "Fecha límite"],
              r.map((x) => [x.nombre, String(x.lugar), String(x.dias), C.fecha(x.corte), C.fecha(x.limite)]))],
          notas,
        };
      },
    },

    pago: {
      campos(form) {
        form.append(el("div", { class: "h-rejilla" }, [
          dineroCampo("Pago para no generar intereses", "total", "8450"),
          dineroCampo("Pago mínimo", "minimo", "744.70"),
          dineroCampo("Mínimo + MSI (si aparece)", "mmsi", "", "Cópialo de tu estado de cuenta."),
          dineroCampo("Mensualidades MSI del mes", "msi", "", "Solo si no aparece «mínimo + MSI»."),
          campo("Tasa ordinaria anual (%)", { nombre: "tasa", modo: "decimal", valor: "52.30", ayuda: "Viene en tu estado de cuenta, sin IVA." }),
          dineroCampo("Cuánto piensas pagar (opcional)", "pago", ""),
        ]));
      },
      calcula(form) {
        const L = lector(form);
        const e = {
          sinIntereses: L.leer("total", "el pago para no generar intereses", { requerido: true, min: 1 }),
          minimo: L.leer("minimo", "el pago mínimo", { requerido: true }),
          minimoMasMSI: L.leer("mmsi", "el mínimo + MSI"),
          msiMes: L.leer("msi", "las mensualidades del mes"),
          tasa: L.leer("tasa", "la tasa anual", { requerido: true, max: 400 }),
          pago: L.leer("pago", "lo que piensas pagar"),
        };
        if (L.errores.length) return { errores: L.errores };
        const r = C.escenariosDePago(e);
        const filas = r.escenarios.concat(r.elegido ? [r.elegido] : []);
        const min = r.escenarios[r.escenarios.length - 1];
        const texto = `Pagando solo el mínimo (${C.dinero(min.pago)}) quedarían ${C.dinero(min.sinCubrir)} sin cubrir: cerca de ${C.dinero(min.total)} de interés con IVA en un mes.`;
        return {
          texto,
          nodos: [dato("Para no generar intereses, paga", C.dinero(r.escenarios[0].pago), "destacado"), el("p", { texto }),
            tabla("Escenarios de pago", ["Escenario", "Pagas", "Sin cubrir", "Interés + IVA al mes"],
              filas.map((x) => [x.etiqueta, C.dinero(x.pago), C.dinero(x.sinCubrir), C.dinero(x.total)]))],
          notas: r.avisos.concat("Es una estimación de un mes (tasa ÷ 12, más IVA). Tu banco calcula con saldo promedio diario y las condiciones de tu contrato; manda tu estado de cuenta."),
        };
      },
    },

    msi: {
      campos(form) {
        const lista = el("div", { class: "h-lista" });
        const agrega = el("button", { type: "button", class: "btn btn-secondary", texto: "Agregar otra compra" });
        const pon = (v = {}) => {
          const i = lista.children.length + 1;
          lista.append(el("fieldset", { class: "h-grupo" }, [el("legend", { texto: `Compra a meses ${i}` }),
            el("div", { class: "h-rejilla" }, [
              dineroCampo("Monto que falta por pagar", `restante${i}`, v.restante || ""),
              dineroCampo("o mensualidad", `mensualidad${i}`, v.mensualidad || ""),
              campo("Meses que faltan", { nombre: `meses${i}`, modo: "numeric", valor: v.meses || "" }),
              campo("Empieza en (meses)", { nombre: `inicio${i}`, modo: "numeric", valor: v.inicio || "0", ayuda: "0 = este mes." }),
            ])]));
          agrega.hidden = lista.children.length >= 10;
        };
        pon({ restante: "12000", meses: "12" });
        pon({ mensualidad: "850", meses: "6" });
        agrega.addEventListener("click", () => { pon(); lista.lastElementChild.querySelector("input").focus(); });
        form.append(lista, agrega, el("fieldset", { class: "h-grupo" }, [el("legend", { texto: "Antes de una compra nueva (opcional)" }),
          el("div", { class: "h-rejilla" }, [dineroCampo("Monto de la compra nueva", "nMonto", ""),
            campo("A cuántos meses", { nombre: "nMeses", modo: "numeric" }),
            campo("Primer cargo en (meses)", { nombre: "nInicio", modo: "numeric", valor: "1", ayuda: "1 = el mes que entra." }),
            dineroCampo("Ingreso mensual (opcional)", "ingreso", "")])]));
      },
      calcula(form) {
        const L = lector(form);
        const compras = [];
        form.querySelectorAll(".h-lista fieldset").forEach((_, k) => {
          const i = k + 1;
          const restante = L.leer(`restante${i}`, `el monto de la compra ${i}`);
          const mensualidad = L.leer(`mensualidad${i}`, `la mensualidad de la compra ${i}`);
          const meses = L.leer(`meses${i}`, `los meses de la compra ${i}`, { requerido: !!(restante || mensualidad), min: 1, max: 60, entero: true });
          const inicio = L.leer(`inicio${i}`, `el inicio de la compra ${i}`, { max: 60, entero: true });
          if (meses && (restante || mensualidad)) compras.push({ restante, mensualidad, meses, inicio: inicio || 0 });
        });
        const monto = L.leer("nMonto", "el monto de la compra nueva");
        const nMeses = L.leer("nMeses", "los meses de la compra nueva", { requerido: !!monto, min: 1, max: 60, entero: true });
        const nInicio = L.leer("nInicio", "el primer cargo", { max: 24, entero: true });
        const ingreso = L.leer("ingreso", "tu ingreso mensual");
        if (L.errores.length) return { errores: L.errores };
        if (!compras.length && !monto) return { vacio: "Captura al menos una compra a meses." };
        const r = C.proyeccionMSI({ compras, ingreso, nueva: monto ? { monto, meses: nMeses, inicio: nInicio ?? 1 } : null });
        const mes = new Intl.DateTimeFormat("es-MX", { month: "short", year: "numeric", timeZone: "UTC" });
        const hoy = new Date();
        const nombreMes = (k) => mes.format(C.fechaEnMes(hoy.getFullYear(), hoy.getMonth() + k, 1));
        const ultimo = nombreMes(r.libreTrasMeses - 1);
        const max = r.pico ? r.pico.despues : 0;
        const barras = el("div", { class: "h-barras", role: "img", "aria-label": `Compromiso por mes, de ${nombreMes(0)} a ${ultimo}. Los valores están en la tabla.` },
          r.meses.slice(0, 24).map((m) => el("i", { style: `height:${max ? Math.max(4, m.despues / max * 100) : 4}%`, title: `${nombreMes(m.k)}: ${C.dinero(m.despues)}` })));
        const texto = `Este mes: ${C.dinero(r.meses[0]?.despues || 0)}. Mes más alto: ${nombreMes(r.pico.k)} (${C.dinero(max)}). Último cargo en ${ultimo}.`;
        const cab = ["Mes", "Compromiso"].concat(monto ? ["Sin la compra nueva"] : [], ingreso ? ["De tu ingreso"] : []);
        return {
          texto,
          nodos: [el("div", { class: "h-datos" }, [dato("Este mes", C.dinero(r.meses[0]?.despues || 0), "destacado"),
              dato("Libre después de", ultimo), dato("Mes más alto", `${nombreMes(r.pico.k)} · ${C.dinero(max)}`),
              dato("Total por pagar", C.dinero(r.totalDespues))]),
            barras,
            tabla("Compromiso mes por mes", cab, r.meses.map((m) => [nombreMes(m.k), C.dinero(m.despues)].concat(monto ? [C.dinero(m.antes)] : [], ingreso ? [`${m.porcentaje} %`] : [])))],
          notas: ["Las mensualidades se reparten en partes iguales y los centavos sobrantes van en la última.",
            "No incluye compras regulares, intereses ni cargos nuevos. Confirma cada mensualidad en tu estado de cuenta."],
        };
      },
    },

    credito: {
      campos(form) {
        form.append(el("div", { class: "h-rejilla" }, [
          dineroCampo("Límite de crédito", "limite", "50000"),
          dineroCampo("Compras regulares y saldo revolvente", "regular", "4200"),
          dineroCampo("Total que falta de compras a MSI", "restante", "12000", "El total, no la mensualidad."),
          dineroCampo("Cargos pendientes (opcional)", "pendientes", ""),
          dineroCampo("Mensualidad MSI de este mes", "mensualidad", "1000"),
        ]));
      },
      calcula(form) {
        const L = lector(form);
        const e = { limite: L.leer("limite", "el límite de crédito", { requerido: true, min: 1 }),
          regular: L.leer("regular", "las compras regulares") || 0, msiRestante: L.leer("restante", "lo que falta de MSI") || 0,
          pendientes: L.leer("pendientes", "los cargos pendientes") || 0, mensualidad: L.leer("mensualidad", "la mensualidad") || 0 };
        if (L.errores.length) return { errores: L.errores };
        const r = C.creditoDisponible(e);
        const texto = `Consumido ${C.dinero(r.consumido)} de ${C.dinero(e.limite)} (${r.usoPct} %). Disponible: ${C.dinero(r.disponible)}. Pago MSI del mes: ${C.dinero(r.pagoMSIdelMes)}.`;
        const notas = ["Las compras a MSI ocupan tu línea por el total que falta, no por la mensualidad.",
          "El disponible real lo marca tu banco: puede haber cargos en tránsito, comisiones o líneas separadas."];
        if (r.excedido) notas.unshift(`Vas ${C.dinero(r.excedido)} por arriba de tu límite según estas cifras.`);
        return { texto, notas, nodos: [el("div", { class: "h-datos" }, [dato("Crédito disponible", C.dinero(r.disponible), "destacado"),
          dato("Crédito consumido", C.dinero(r.consumido)), dato("Uso de la línea", `${r.usoPct} %`), dato("Pago MSI de este mes", C.dinero(r.pagoMSIdelMes))]), el("p", { texto })] };
      },
    },

    atraso: {
      campos(form) {
        form.append(el("div", { class: "h-rejilla" }, [
          dineroCampo("Comisión por pago tardío (sin IVA)", "comision", "400", "La dice tu estado de cuenta o contrato."),
          dineroCampo("Monto que no se pagó", "monto", "8450"),
          campo("Tasa ordinaria anual (%)", { nombre: "tasa", modo: "decimal", valor: "52.30" }),
          campo("Días de atraso", { nombre: "dias", modo: "numeric", valor: "1" }),
        ]));
      },
      calcula(form) {
        const L = lector(form);
        const e = { comision: L.leer("comision", "la comisión") || 0, monto: L.leer("monto", "el monto no pagado", { requerido: true }),
          tasa: L.leer("tasa", "la tasa anual", { requerido: true, max: 400 }), dias: L.leer("dias", "los días de atraso", { requerido: true, max: 365, entero: true }) };
        if (L.errores.length) return { errores: L.errores };
        const r = C.costoDeAtraso(e);
        const texto = `Con ${e.dias} día(s) de atraso el costo estimado es ${C.dinero(r.total)}: ${C.dinero(r.comisionTotal)} de comisión con IVA y ${C.dinero(r.interesTotal)} de interés con IVA.`;
        return { texto, nodos: [el("div", { class: "h-datos" }, [dato("Total estimado", C.dinero(r.total), "destacado"),
          dato("Comisión + IVA", C.dinero(r.comisionTotal)), dato("Interés + IVA", C.dinero(r.interesTotal))]), el("p", { texto })],
          notas: ["El interés usa tasa ÷ 360 por día. Comisiones, intereses, días de gracia y efectos en tu historial de crédito cambian según el banco y el contrato.",
            "Algunos bancos cobran intereses sobre un periodo mayor o sobre todo el saldo: revisa tu contrato."] };
      },
    },
  };

  function hoyISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  document.querySelectorAll("[data-herramienta]").forEach((caja) => {
    const h = HERRAMIENTAS[caja.dataset.herramienta];
    if (!h) return;
    const form = el("form", { class: "h-form", novalidate: true });
    const errores = el("div", { class: "h-errores", role: "alert", hidden: true });
    const estado = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
    const salida = el("div", { class: "h-salida" });
    h.campos(form);
    form.append(errores, el("div", { class: "h-acciones" }, [el("button", { type: "submit", class: "btn", texto: "Calcular" }),
      el("button", { type: "reset", class: "btn btn-secondary", texto: "Restablecer" })]));
    const vacio = (msg) => salida.replaceChildren(el("p", { class: "h-vacio", texto: msg }));
    vacio("Tus resultados aparecen aquí. Los campos traen un ejemplo que puedes cambiar.");

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const r = h.calcula(form);
      errores.hidden = !r.errores;
      if (r.errores) {
        errores.replaceChildren(el("p", { texto: "Falta corregir algo:" }), el("ul", {}, r.errores.map((e) => el("li", { texto: e.msg }))));
        vacio("Corrige los campos marcados para ver el resultado.");
        r.errores[0].input.focus();
        return;
      }
      if (r.vacio) { vacio(r.vacio); estado.textContent = r.vacio; return; }
      const copiar = el("button", { type: "button", class: "btn btn-secondary", texto: "Copiar resultado" });
      copiar.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(r.texto); copiar.textContent = "Copiado"; estado.textContent = "Resultado copiado."; }
        catch { copiar.textContent = "No se pudo copiar"; estado.textContent = "No se pudo copiar. Selecciona el texto y cópialo a mano."; }
      });
      const imprimir = el("button", { type: "button", class: "btn btn-secondary", texto: "Imprimir" });
      imprimir.addEventListener("click", () => window.print());
      salida.replaceChildren(...r.nodos, el("ul", { class: "h-notas" }, r.notas.map((n) => el("li", { texto: n }))),
        el("div", { class: "h-acciones" }, [copiar, imprimir]),
        el("p", { class: "h-ayuda", texto: "Se calcula en tu navegador y no se envía ni se guarda. Si copias o imprimes el resultado, lleva tus cifras." }));
      estado.textContent = r.texto;
    });
    form.addEventListener("reset", () => setTimeout(() => { errores.hidden = true; form.querySelectorAll("[aria-invalid]").forEach((i) => i.removeAttribute("aria-invalid")); vacio("Tus resultados aparecen aquí."); }, 0));
    caja.append(form, salida, estado);
  });
})();
