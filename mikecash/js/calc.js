/* MikeCash · fórmulas de las calculadoras web. Funciones puras, sin DOM ni red.
   Las usa js/herramientas.js en el navegador y tests/calc.mjs en Node.
   Fechas: siempre en UTC a medianoche, para que no las mueva la zona horaria ni el horario de verano.
   Dinero: se calcula en centavos enteros para no perder ni inventar centavos. */
(function (root) {
  "use strict";
  const DIA = 86400000;
  const IVA = 0.16;

  // ---------- Fechas ----------
  const utc = (y, m, d) => new Date(Date.UTC(y, m, d));
  const diasDelMes = (y, m) => utc(y, m + 1, 0).getUTCDate();
  /* Día 29, 30 o 31 en un mes corto: se usa el último día del mes. m puede salirse de 0…11. */
  function fechaEnMes(y, m, dia) {
    const base = utc(y, m, 1);
    const yy = base.getUTCFullYear(), mm = base.getUTCMonth();
    return utc(yy, mm, Math.min(Math.max(dia, 1), diasDelMes(yy, mm)));
  }
  const dias = (a, b) => Math.round((b - a) / DIA);
  function deISO(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    if (!m) return null;
    const f = utc(+m[1], +m[2] - 1, +m[3]);
    return f.getUTCMonth() === +m[2] - 1 && f.getUTCDate() === +m[3] ? f : null;
  }
  const aISO = (f) => f.toISOString().slice(0, 10);

  /* Convención (la misma de la app): una compra hecha EL DÍA de corte entra en ese corte.
     Muchos bancos la registran según la fecha y hora en que se aplica: hay que confirmarlo en el estado de cuenta. */
  function corteDeCompra(compra, diaCorte) {
    const y = compra.getUTCFullYear(), m = compra.getUTCMonth();
    const esteMes = fechaEnMes(y, m, diaCorte);
    return compra <= esteMes ? esteMes : fechaEnMes(y, m + 1, diaCorte);
  }
  /* Fecha límite: la primera vez que llega «diaPago» DESPUÉS del corte. Si cae el mismo día o antes, es el mes siguiente.
     finDeSemana: true = sábado y domingo pasan al lunes (cada banco decide; no incluye días festivos). */
  function fechaLimite(corte, diaPago, finDeSemana) {
    const y = corte.getUTCFullYear(), m = corte.getUTCMonth();
    let f = fechaEnMes(y, m, diaPago);
    if (f <= corte) f = fechaEnMes(y, m + 1, diaPago);
    if (finDeSemana) {
      const s = f.getUTCDay();
      if (s === 6) f = new Date(+f + 2 * DIA);
      if (s === 0) f = new Date(+f + DIA);
    }
    return f;
  }
  function financiamiento(compra, diaCorte, diaPago, finDeSemana) {
    const corte = corteDeCompra(compra, diaCorte);
    const limite = fechaLimite(corte, diaPago, finDeSemana);
    return { corte, limite, dias: dias(compra, limite), esDiaDeCorte: +corte === +compra };
  }
  /* Ordena: más días primero; empate → menor uso de línea (si hay límite); si siguen iguales, mismo lugar.
     Una tarjeta sin línea suficiente (saldo >= límite) baja al final. */
  function rankear(tarjetas, compra, finDeSemana) {
    const filas = tarjetas.map((t, i) => {
      const r = financiamiento(compra, t.corte, t.pago, finDeSemana);
      const uso = t.limite > 0 ? Math.max(0, t.saldo || 0) / t.limite : null;
      return Object.assign({ i, nombre: t.nombre || `Tarjeta ${i + 1}`, uso, sinLinea: uso !== null && uso >= 1 }, r);
    });
    const orden = (a, b) => (a.sinLinea - b.sinLinea) || (b.dias - a.dias) || ((a.uso ?? 0) - (b.uso ?? 0));
    filas.sort((a, b) => orden(a, b) || a.i - b.i);
    filas.forEach((f, k) => { f.lugar = k > 0 && orden(filas[k - 1], f) === 0 ? filas[k - 1].lugar : k + 1; });
    return filas;
  }

  // ---------- Dinero ----------
  const cent = (x) => Math.round((Number(x) || 0) * 100);
  const pesos = (c) => c / 100;
  const redondea = (x) => Math.round(x * 100) / 100;

  /* Estimación de UN mes: monto sin cubrir × tasa anual ÷ 12, más IVA del 16 % sobre el interés.
     El banco calcula con saldo promedio diario y las condiciones del contrato: esto es una referencia. */
  function interesMensual(monto, tasaAnualPct) {
    const interes = redondea(Math.max(0, monto) * (tasaAnualPct / 100) / 12);
    const iva = redondea(interes * IVA);
    return { interes, iva, total: redondea(interes + iva) };
  }

  /* e = { sinIntereses, minimo, minimoMasMSI?, msiMes?, tasa, pago? }
     Si no viene «mínimo + MSI», se aproxima como mínimo + MSI del mes (y se marca aproximado). */
  function escenariosDePago(e) {
    const total = Math.max(0, e.sinIntereses);
    const msi = Math.max(0, e.msiMes || 0);
    let mmsi = e.minimoMasMSI > 0 ? e.minimoMasMSI : (msi > 0 ? redondea(e.minimo + msi) : null);
    if (mmsi !== null) mmsi = Math.min(mmsi, total);
    const uno = (id, etiqueta, pago) => {
      const sinCubrir = redondea(Math.max(0, total - pago));
      return Object.assign({ id, etiqueta, pago: redondea(pago), sinCubrir }, interesMensual(sinCubrir, e.tasa));
    };
    const lista = [uno("total", "Pago para no generar intereses", total)];
    if (mmsi !== null) lista.push(uno("minimo-msi", "Mínimo + meses sin intereses", mmsi));
    lista.push(uno("minimo", "Pago mínimo", Math.min(Math.max(0, e.minimo), total)));
    const elegido = e.pago >= 0 && e.pago !== null && e.pago !== undefined && e.pago !== ""
      ? uno("elegido", "Lo que piensas pagar", Math.min(e.pago, total)) : null;
    const avisos = [];
    if (e.minimo > total) avisos.push("El mínimo que escribiste es mayor que el pago para no generar intereses: revisa las dos cifras.");
    if (!(e.minimoMasMSI > 0) && msi > 0) avisos.push("«Mínimo + MSI» es una aproximación (mínimo más tus mensualidades). Usa la cifra de tu estado de cuenta si viene.");
    if (msi > 0 && e.minimo < msi) avisos.push("El pago mínimo no alcanza a cubrir tus mensualidades sin intereses de este mes.");
    if (elegido && msi > 0 && elegido.pago < msi) avisos.push("Lo que piensas pagar no cubre tus mensualidades: esa parte puede empezar a generar intereses o afectar la promoción.");
    if (elegido && elegido.pago < Math.min(e.minimo, total)) avisos.push("Lo que piensas pagar es menor que el mínimo: además de intereses, lo normal es que haya comisión por pago tardío o incompleto.");
    return { escenarios: lista, elegido, avisos };
  }

  // ---------- Meses sin intereses ----------
  /* Reparte un total en n mensualidades; los centavos que sobran van en la última. */
  function mensualidades(total, n) {
    const c = cent(total), base = Math.floor(c / n);
    const out = Array(n).fill(base);
    out[n - 1] = c - base * (n - 1);
    return out.map(pesos);
  }
  /* compras: [{ nombre, restante?, mensualidad?, meses, inicio }]  inicio = meses a partir de este (0 = este mes).
     nueva:   { monto, meses, inicio } opcional.  ingreso: número opcional. */
  function proyeccionMSI({ compras = [], nueva = null, ingreso = 0 }) {
    const planes = compras.filter((p) => p.meses > 0 && (p.restante > 0 || p.mensualidad > 0)).map((p) => ({
      inicio: Math.max(0, p.inicio || 0),
      pagos: p.restante > 0 ? mensualidades(p.restante, p.meses) : Array(p.meses).fill(redondea(p.mensualidad)),
    }));
    const extra = nueva && nueva.monto > 0 && nueva.meses > 0
      ? { inicio: Math.max(0, nueva.inicio || 0), pagos: mensualidades(nueva.monto, nueva.meses) } : null;
    const todos = extra ? planes.concat(extra) : planes;
    const n = Math.min(120, todos.reduce((m, p) => Math.max(m, p.inicio + p.pagos.length), 0));
    const suma = (lista, k) => lista.reduce((s, p) => s + cent(p.pagos[k - p.inicio] || 0), 0);
    const meses = Array.from({ length: n }, (_, k) => {
      const antes = pesos(suma(planes, k)), despues = pesos(suma(todos, k));
      return { k, antes, despues, porcentaje: ingreso > 0 ? redondea(despues / ingreso * 100) : null };
    });
    const totalDe = (lista) => pesos(lista.reduce((s, p) => s + p.pagos.reduce((a, x) => a + cent(x), 0), 0));
    let pico = null;
    for (const m of meses) if (!pico || m.despues > pico.despues) pico = m;
    return { meses, pico, libreTrasMeses: n, totalAntes: totalDe(planes), totalDespues: totalDe(todos) };
  }

  // ---------- Crédito disponible ----------
  function creditoDisponible({ limite, regular = 0, msiRestante = 0, pendientes = 0, mensualidad = 0 }) {
    const consumido = pesos(cent(regular) + cent(msiRestante) + cent(pendientes));
    const disponible = pesos(cent(limite) - cent(consumido));
    return { consumido, disponible: Math.max(0, disponible), excedido: disponible < 0 ? -disponible : 0,
      pagoMSIdelMes: redondea(mensualidad), usoPct: limite > 0 ? redondea(consumido / limite * 100) : null };
  }

  // ---------- Costo de un atraso ----------
  /* Comisión + IVA, más interés diario (tasa anual ÷ 360, convención bancaria usual) + IVA. */
  function costoDeAtraso({ comision = 0, monto = 0, tasa = 0, dias: d = 0 }) {
    const comisionIVA = redondea(comision * IVA);
    const interes = redondea(monto * (tasa / 100) / 360 * Math.max(0, d));
    const interesIVA = redondea(interes * IVA);
    return { comision: redondea(comision), comisionIVA, comisionTotal: redondea(comision + comisionIVA),
      interes, interesIVA, interesTotal: redondea(interes + interesIVA),
      total: redondea(comision + comisionIVA + interes + interesIVA) };
  }

  const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
  const fechaLarga = new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  root.MCCalc = { IVA, fechaEnMes, deISO, aISO, dias, corteDeCompra, fechaLimite, financiamiento, rankear,
    interesMensual, escenariosDePago, mensualidades, proyeccionMSI, creditoDisponible, costoDeAtraso,
    dinero: (x) => mxn.format(x), fecha: (f) => fechaLarga.format(f) };
})(typeof window !== "undefined" ? window : globalThis);
