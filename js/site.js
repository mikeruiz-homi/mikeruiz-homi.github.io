/* AppsMike · sitio paraguas. Sin trackers, sin dependencias. */

/* ===== CONFIGURACIÓN: lo único que hay que llenar antes de publicar ===== */
// Buzón oficial. Si cambia: esta línea, los mailto de soporte/index.html y los pies.
const SOPORTE_EMAIL = "soporte@mikeruiz.com.mx";
/* ======================================================================= */

(function () {
  "use strict";
  // Marca que el JavaScript cargó: lo que depende de JS (filtros, menú) solo se muestra con esta clase.
  document.documentElement.classList.add("js");

  // --- Menú del iPhone ---
  const menuBtn = document.querySelector("[data-menu]");
  const menu = menuBtn && document.getElementById(menuBtn.getAttribute("aria-controls"));
  if (menuBtn && menu) {
    const cerrar = () => { menu.classList.remove("abierto"); menuBtn.setAttribute("aria-expanded", "false"); };
    menuBtn.addEventListener("click", () => {
      const abrir = menuBtn.getAttribute("aria-expanded") !== "true";
      menu.classList.toggle("abierto", abrir);
      menuBtn.setAttribute("aria-expanded", String(abrir));
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", cerrar));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") { cerrar(); menuBtn.focus(); } });
  }

  // --- Correo de soporte visible (texto y enlaces) ---
  document.querySelectorAll("[data-correo]").forEach((el) => {
    el.textContent = SOPORTE_EMAIL;
    if (el.tagName === "A") el.href = "mailto:" + SOPORTE_EMAIL;
  });

  catalogo();
  soporte();

  // --- Catálogo del inicio: filtros por tema y búsqueda (las tarjetas ya están en el HTML) ---
  function catalogo() {
    const lista = document.getElementById("lista-apps");
    if (!lista) return;
    const tarjetas = [...lista.querySelectorAll(".tarjeta")];
    const filtros = [...document.querySelectorAll("[data-filtro]")];
    const input = document.getElementById("buscar");
    const conteo = document.querySelector("[data-conteo]");
    const vacio = document.querySelector("[data-vacio]");
    const qSpan = vacio && vacio.querySelector("[data-q]");
    const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const textos = new Map(tarjetas.map((t) => [t, norm(t.textContent + " " + (t.dataset.claves || ""))]));
    let filtro = "todas";

    function aplicar() {
      const q = input ? input.value : "";
      const nq = norm(q.trim());
      let n = 0;
      tarjetas.forEach((t) => {
        const cats = (t.dataset.cats || "").split(/\s+/);
        const ve = (filtro === "todas" || cats.includes(filtro)) && (!nq || textos.get(t).includes(nq));
        t.hidden = !ve;
        if (ve) n++;
      });
      lista.hidden = n === 0;
      if (vacio) vacio.hidden = n !== 0;
      if (qSpan) qSpan.textContent = q.trim();
      if (conteo) conteo.textContent = n === 0 ? "Sin resultados" : (n === 1 ? "1 app" : n + " apps");
    }
    filtros.forEach((b) => b.addEventListener("click", () => {
      filtro = b.dataset.filtro;
      filtros.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      aplicar();
    }));
    if (input) input.addEventListener("input", aplicar);
    const limpiar = document.querySelector("[data-limpiar]");
    if (limpiar) limpiar.addEventListener("click", () => {
      if (input) input.value = "";
      filtro = "todas";
      filtros.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.filtro === "todas")));
      aplicar();
      if (input) input.focus();
    });
    aplicar();
  }

  // --- Formulario de soporte: valida, arma un correo (mailto:) y lo abre en la app de correo ---
  function soporte() {
    const form = document.querySelector("[data-soporte]");
    if (!form) return;
    const APPS = { mikecash: "MikeCash", mikevoice: "MikeVoice", mikepack: "MikePack", eka: "EKA", mikefecha: "MikeFecha", mikeclipboard: "MikeClipboard", mikeframes: "MikeFrames", supermama: "Super Mamá", superpapa: "Super Papá", web: "Otra cosa" };
    const TEMAS = { duda: "Tengo una duda", falla: "Algo no funciona", compras: "Compras y suscripciones", idea: "Una sugerencia" };
    const $ = (s) => form.querySelector(s);
    const appBtns = [...form.querySelectorAll("[data-app]")];
    const fsApp = $("[data-fs-app]");
    const tema = $("#tema"), correo = $("#correo"), mensaje = $("#mensaje");
    const alerta = $("[data-alerta]"), alertaTxt = $("[data-alerta-txt]");
    const errApp = $("[data-err=app]"), errTema = $("[data-err=tema]"), errCorreo = $("[data-err=correo]"), errMensaje = $("[data-err=mensaje]");
    const contador = $("[data-contador]");
    const btn = $("[data-enviar]"), btnTxt = $("[data-enviar-txt]");
    const exito = document.querySelector("[data-exito]");
    let app = null, intentado = false;

    // Se puede reemplazar en pruebas para no abrir la app de correo.
    window.appsmikeSoporte = window.appsmikeSoporte || { abrir: (url) => { window.location.href = url; } };

    const errores = () => ({
      app: !app,
      tema: !tema.value,
      correo: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo.value.trim()),
      mensaje: mensaje.value.trim().length < 20,
    });

    function pintar() {
      const largo = mensaje.value.trim().length;
      contador.textContent = largo === 1 ? "1 carácter" : largo + " caracteres";
      const v = errores();
      const show = intentado;
      fsApp.classList.toggle("err-app", show && v.app);
      errApp.textContent = show && v.app ? "Elige una app para saber a quién le toca." : "";
      errTema.textContent = show && v.tema ? "Elige un tema." : "";
      errCorreo.textContent = show && v.correo ? "Escribe un correo completo, como nombre@ejemplo.com." : "";
      errMensaje.textContent = show && v.mensaje ? "Cuéntanos un poco más: al menos 20 caracteres." : "";
      tema.setAttribute("aria-invalid", String(show && v.tema));
      correo.setAttribute("aria-invalid", String(show && v.correo));
      mensaje.setAttribute("aria-invalid", String(show && v.mensaje));
      const n = show ? Object.values(v).filter(Boolean).length : 0;
      alerta.hidden = n === 0;
      alertaTxt.textContent = n === 1 ? "Falta 1 dato para preparar tu correo. Está marcado abajo."
        : "Faltan " + n + " datos para preparar tu correo. Están marcados abajo.";
      return n;
    }

    appBtns.forEach((b) => b.addEventListener("click", () => {
      app = b.dataset.app;
      appBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      pintar();
    }));
    [tema, correo, mensaje].forEach((el) => el.addEventListener(el.tagName === "SELECT" ? "change" : "input", pintar));

    function armarCorreo() {
      const asunto = "[" + APPS[app] + "] " + TEMAS[tema.value];
      const cuerpo = "App: " + APPS[app] + "\nTema: " + TEMAS[tema.value] + "\nCorreo para responder: " + correo.value.trim() +
        "\n\n" + mensaje.value.trim() + "\n";
      return "mailto:" + SOPORTE_EMAIL + "?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo);
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      intentado = true;
      if (pintar() > 0) { alerta.focus(); return; }
      // Enviando: el botón espera mientras se arma el correo.
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      btnTxt.textContent = "Preparando tu correo…";
      const url = armarCorreo();
      setTimeout(() => {
        window.appsmikeSoporte.abrir(url);
        exito.querySelector("[data-r=app]").textContent = APPS[app];
        exito.querySelector("[data-r=tema]").textContent = TEMAS[tema.value];
        exito.querySelector("[data-r=correo]").textContent = correo.value.trim();
        form.hidden = true;
        exito.hidden = false;
        exito.querySelector("h2").focus();
      }, 700);
    });

    const otro = document.querySelector("[data-otro]");
    if (otro) otro.addEventListener("click", () => {
      form.reset();
      app = null; intentado = false;
      appBtns.forEach((x) => x.setAttribute("aria-pressed", "false"));
      btn.disabled = false;
      btn.removeAttribute("aria-busy");
      btnTxt.textContent = "Preparar correo";
      exito.hidden = true;
      form.hidden = false;
      pintar();
      if (appBtns[0]) appBtns[0].focus();
    });
    pintar();
  }
})();
