/* --- js-ajustes.js --- */
/* 1) Índice: reordena el footer (estadísticas, conectados, bienvenida con avatar, grupos con iconos).
   2) Perfil: la ficha se reparte en tres pestañas; el inventario y medallero
      (.rinv) se quedan fuera de las pestañas, siempre visibles.
   Ambos esperan a que el resto de scripts hayan pintado su parte. */
(function () {
  function esperar(fn, intentos) {
    if (fn()) return;
    if (intentos > 0) setTimeout(function () { esperar(fn, intentos - 1); }, 100);
  }

  /* 1. Índice: orden del footer según el esquema
        Estadísticas · [conectados + 48 h | bienvenida] · grupos · créditos · afiliados
     Todo lo de #rstatscontainer se coloca con CSS (grid); aquí solo se mete Database
     dentro del contenedor y se sube "Estadísticas" encima. */
  var ICONOS = {
    /* Cada grupo: SVG propio (currentColor) o, si empieza por http, la URL de una
       imagen (p. ej. un icono de Flaticon subido a imgur). La clave es el nombre
       del grupo en minúsculas y sin acentos. */
    divine:    '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    infamous:  '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
    notorious: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4v1a3 3 0 0 0 4 2.8M16 6h4v1a3 3 0 0 1-4 2.8M12 13v4M10 17h4v3h-4zM8.5 20h7"/>',
    notable:   '<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4v1a3 3 0 0 0 4 2.8M16 6h4v1a3 3 0 0 1-4 2.8M12 13v4M10 17h4v3h-4zM8.5 20h7"/>',
    underdogs: '<path d="M6 17l6-6 6 6M6 11l6-6 6 6"/>',
    unknown:   '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8M12 17h.01"/>',
    ordinary:  '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    authority: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9 12l2.2 2.2L15.5 10"/>',
    missing:   '<g stroke-dasharray="2.6 2.6"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></g>',
    /* Clases del foro (se reconocen por su letra: "S", "Clase S", "S - Excepcional"...) */
    s: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    a: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9 12l2.2 2.2L15.5 10"/>',
    b: '<path d="M6 17l6-6 6 6M6 11l6-6 6 6"/>',
    c: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    d: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    e: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8M12 17h.01"/>',
    v: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>'
  };
  var NOMBRE_CLASE = { excepcional: "s", superior: "a", avanzado: "b", limitado: "c", entrenamiento: "d", revelado: "e", villano: "v" };
  function letraClase(key) {
    var m = key.match(/^(?:clase |class )?([sabcdev])(?: |$)/);
    if (m) return m[1];
    for (var n in NOMBRE_CLASE) if (key.indexOf(n) > -1) return NOMBRE_CLASE[n];
    return "";
  }
  var norm = function (t) {
    return (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  };

  function iconosGrupos(rdb) {
    rdb.querySelectorAll(".rdb__g").forEach(function (g) {
      if (g.querySelector(".rdb__gico")) return;
      var nom = g.querySelector(".rdb__gname");
      var key = norm(nom ? nom.textContent : "");
      var ico = document.createElement("span");
      ico.className = "rdb__gico";
      var def = ICONOS[key] || ICONOS[letraClase(key)];
      if (def && /^https?:/i.test(def)) ico.innerHTML = '<img alt="" src="' + def + '">';
      else ico.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        (def || '<circle cx="12" cy="12" r="8"/>') + '</svg>';
      g.insertBefore(ico, g.firstChild);
      g.setAttribute("aria-label", nom ? nom.textContent : "");
    });
  }

  /* avatar del último usuario registrado: se lee de su perfil (misma web, sin permisos) */
  function avatarNuevo() {
    var nu = document.querySelector("#rstatscontainer .rnewestuser");
    if (!nu || nu.querySelector(".rnewest__avatar")) return;
    var a = nu.querySelector("a[href]");
    if (!a) return;
    var href = a.getAttribute("href"), clave = "bts-avatar:" + href;
    var poner = function (src) {
      if (!src || nu.querySelector(".rnewest__avatar")) return;
      var im = new Image();
      im.className = "rnewest__avatar"; im.alt = ""; im.src = src;
      nu.appendChild(im);
    };
    try { var guardado = sessionStorage.getItem(clave); if (guardado) { poner(guardado); return; } } catch (e) {}
    fetch(href, { credentials: "same-origin" }).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var im = doc.querySelector("#profile-advanced-right .module img, #profile-advanced-right img, .rperfil__avatarimg img");
      var src = im && (im.getAttribute("src") || im.getAttribute("data-src"));
      if (src) { try { sessionStorage.setItem(clave, src); } catch (e) {} poner(src); }
    }).catch(function () {});
  }

  /* Ventana "Conectados en las últimas 48h": lee la lista de miembros ordenada por
     última visita y se queda con quienes entraron en las últimas 48 horas (incluye
     a los que están conectados ahora). Si la plantilla ya trae esa lista, usa esa. */
  var MESES = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11 };
  /* Formatos que usa el foro: "Hoy a las 23:04", "Ayer a las 10:00", "11/10/2026 22:00"
     y "Dom 11 Oct 2026 - 21:21". `ref` = fecha y hora actuales del foro. */
  function fechaDe(txt, ref) {
    txt = (txt || "").replace(/\s+/g, " ").trim();
    var h = txt.match(/(\d{1,2}):(\d{2})/), hh = h ? +h[1] : 0, mm = h ? +h[2] : 0, d;
    if (/^hoy/i.test(norm(txt))) { d = new Date(ref || new Date()); d.setHours(hh, mm, 0, 0); return d; }
    if (/^ayer/i.test(norm(txt))) { d = new Date(ref || new Date()); d.setDate(d.getDate() - 1); d.setHours(hh, mm, 0, 0); return d; }
    var n = txt.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (n) return new Date(+n[3], +n[2] - 1, +n[1], hh, mm);
    var m = txt.match(/(\d{1,2})\s+([A-Za-zñÑ]{3})\.?\s+(\d{4})/);
    if (!m) return null;
    var mes = MESES[norm(m[2]).slice(0, 3)];
    return mes === undefined ? null : new Date(+m[3], mes, +m[1], hh, mm);
  }
  function ahoraDelForo() {
    var el = document.querySelector(".rcurrtime");
    return (el && fechaDe(el.textContent, null)) || new Date();
  }
  function leerPagina(url, ref) {
    return fetch(url, { credentials: "same-origin" }).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var out = [], idx = -1, filas = doc.querySelectorAll("table#memberlist tr, tr");
      for (var i = 0; i < filas.length && idx < 0; i++) {
        var hs = filas[i].querySelectorAll("th");
        for (var c = 0; c < hs.length; c++) if (/visita|activ/i.test(hs[c].textContent + " " + hs[c].className)) { idx = c; break; }
      }
      if (idx < 0) return null;
      var vistos = [];
      filas.forEach(function (tr) {
        if (tr.querySelector("th") || vistos.indexOf(tr) > -1) return;
        vistos.push(tr);
        var celdas = tr.children;
        var link = Array.prototype.filter.call(tr.querySelectorAll("a[href]"), function (x) { return /\/u\d+/.test(x.getAttribute("href")); })[0];
        if (!link || celdas.length <= idx) return;
        var f = fechaDe(celdas[idx].textContent, ref);
        if (!f) return;
        var sp = link.querySelector("[style*='color']");
        out.push({ nombre: link.textContent.replace(/ /g, " ").trim(), href: link.getAttribute("href"), fecha: f, color: (sp && sp.style.color) || link.style.color || "" });
      });
      return out;
    });
  }
  /* Recorre hasta 6 páginas (30 miembros cada una) de una lista de miembros */
  function leerMiembros(base, ref) {
    var todos = [];
    var paso = function (n) {
      var url = base + (base.indexOf("?") > -1 ? "&" : "?") + "start=" + (n * 30);
      return leerPagina(url, ref).then(function (m) {
        if (m === null) return n === 0 ? null : todos;
        todos = todos.concat(m);
        return (m.length >= 30 && n < 5) ? paso(n + 1) : todos;
      });
    };
    return paso(0);
  }
  function conectados48() {
    var cont = document.getElementById("rstatscontainer");
    if (!cont) return;
    var box = cont.querySelector(".ronlineuserslist");
    if (!box) {
      box = document.createElement("div"); box.className = "ronlineuserslist";
      var lg = cont.querySelector(".rlogged");
      if (lg) lg.after(box); else cont.appendChild(box);
    }
    if (box.querySelector(".r48__title")) return;
    var nativo = box.textContent.replace(/\s+/g, " ").trim();
    box.innerHTML = '<div class="r48__title">Conectados en las últimas 48h</div><div class="r48__list"></div>';
    var lista = box.querySelector(".r48__list");
    var pintar = function (usuarios) {
      lista.innerHTML = "";
      if (!usuarios || !usuarios.length) { lista.innerHTML = '<span class="r48__vacio">Nadie se ha conectado en las últimas 48 horas.</span>'; return; }
      var enlaces = usuarios.map(function (u) {
        var a = document.createElement("a");
        a.className = "r48__u"; a.href = u.href; a.textContent = u.nombre;
        var c = u.color || colorPagina(u.href);
        if (c) a.style.color = c;
        return a;
      });
      conSeparadores(lista, enlaces);
    };
    var ahora = ahoraDelForo(), limite = ahora.getTime() - 48 * 3600 * 1000;
    var clave = "bts-48h", guardado = null;
    try { guardado = JSON.parse(sessionStorage.getItem(clave) || "null"); } catch (e) {}
    if (guardado && Date.now() - guardado.t < 300000) { pintar(guardado.u); return; }
    var urls = ["/memberlist?mode=lastvisit&order=DESC", "/memberlist"];
    var intentar = function (i) {
      if (i >= urls.length) {
        if (nativo) lista.textContent = nativo;
        else lista.innerHTML = '<span class="r48__vacio">No se pudo leer la última visita de los miembros.</span>';
        if (window.console) console.info("[BTS] 48h: la lista de miembros no trae columna de última visita.");
        return;
      }
      leerMiembros(urls[i], ahora).then(function (m) {
        if (!m) { intentar(i + 1); return; }
        var activos = m.filter(function (u) { return u.fecha.getTime() >= limite; })
          .sort(function (a, b) { return b.fecha - a.fecha; });
        var vistos = {}, unicos = activos.filter(function (u) { if (vistos[u.nombre]) return false; vistos[u.nombre] = 1; return true; }).slice(0, 80);
        try { sessionStorage.setItem(clave, JSON.stringify({ t: Date.now(), u: unicos.map(function (u) { return { nombre: u.nombre, href: u.href, color: u.color }; }) })); } catch (e) {}
        pintar(unicos);
      }).catch(function () { intentar(i + 1); });
    };
    intentar(0);
  }

  /* Color de grupo de un usuario: el que trae su enlace en la lista de miembros; si falta,
     se busca en cualquier otro enlace a su perfil de la página (autores de mensajes, último usuario…). */
  function colorDeEnlace(a) {
    if (!a) return "";
    var sp = a.querySelector("[style*='color'], font[color]");
    if (sp) return sp.style.color || sp.getAttribute("color") || "";
    return a.style.color || "";
  }
  var mapaColores = null;
  function colorPagina(href) {
    if (!mapaColores) {
      mapaColores = {};
      document.querySelectorAll("a[href*='/u']").forEach(function (a) {
        var h = a.getAttribute("href"), c = colorDeEnlace(a);
        if (c && !mapaColores[h]) mapaColores[h] = c;
      });
    }
    return mapaColores[href] || "";
  }
  /* Nombres separados por " · " (sin cajas) */
  function conSeparadores(lista, enlaces) {
    lista.innerHTML = "";
    enlaces.forEach(function (a, i) {
      if (i) { var sp = document.createElement("span"); sp.className = "r48__sep"; sp.textContent = " · "; lista.appendChild(sp); }
      lista.appendChild(a);
    });
  }

  /* "¿Quién está en línea?": los nombres pasan al mismo estilo de etiqueta que los de 48h
     (se quitan las comas y el texto suelto; la etiqueta "Usuarios registrados:" queda arriba) */
  function estiloConectados() {
    var caja = document.querySelector("#rstatscontainer .rloggedinlist");
    if (!caja || caja.querySelector(".r48__list")) return;
    var enlaces = Array.prototype.slice.call(caja.querySelectorAll("a[href]"));
    if (!enlaces.length) return;
    var primero = enlaces[0], etiqueta = "";
    var n = caja.firstChild;
    while (n && !(n === primero || (n.contains && n.contains(primero)))) { etiqueta += n.textContent; n = n.nextSibling; }
    etiqueta = etiqueta.replace(/\s+/g, " ").trim();
    var lista = document.createElement("div");
    lista.className = "r48__list";
    enlaces.forEach(function (a) {
      a.classList.add("r48__u");
      if (!colorDeEnlace(a)) { var c = colorPagina(a.getAttribute("href")); if (c) a.style.color = c; }
    });
    conSeparadores(lista, enlaces);
    caja.innerHTML = "";
    if (etiqueta) { var l = document.createElement("div"); l.className = "rlog__label"; l.textContent = etiqueta; caja.appendChild(l); }
    caja.appendChild(lista);
  }

  /* Barra lateral: tres botones arriba (ir al inicio, cambiar claro/oscuro, ir al final).
     El tema se guarda en localStorage ("bts-tema") y se aplica con html[data-bts-tema="claro"]. */
  function herramientasRail() {
    var nav = document.querySelector("#page-header .navbar");
    if (!nav) return false;
    var viejo = nav.querySelector(".bts-sidebar-avatar"); if (viejo && viejo.parentNode) viejo.parentNode.removeChild(viejo);
    if (nav.querySelector(".bts-rail-tools")) return true;
    var host = nav.querySelector(".inner") || nav;
    var raiz = document.documentElement;
    var caja = document.createElement("div"); caja.className = "bts-rail-tools";
    var boton = function (cls, icono, titulo, fn) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "bts-rail-btn " + cls; b.title = titulo; b.setAttribute("aria-label", titulo);
      b.innerHTML = '<i class="fa-solid ' + icono + '" aria-hidden="true"></i>';
      b.addEventListener("click", fn);
      return b;
    };
    var claro = function () { return raiz.getAttribute("data-bts-tema") === "claro"; };
    var tema = boton("bts-rail-btn--tema", "fa-sun", "Cambiar entre tema claro y oscuro", function () {
      var c = !claro();
      if (c) raiz.setAttribute("data-bts-tema", "claro"); else raiz.removeAttribute("data-bts-tema");
      try { localStorage.setItem("bts-tema", c ? "claro" : "oscuro"); } catch (e) {}
      pintar();
    });
    var pintar = function () {
      var i = tema.querySelector("i");
      i.className = "fa-solid " + (claro() ? "fa-moon" : "fa-sun");
      tema.title = claro() ? "Cambiar a tema oscuro" : "Cambiar a tema claro";
    };
    caja.appendChild(boton("bts-rail-btn--arriba", "fa-angle-up", "Ir arriba del todo", function () {
      try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); }
    }));
    caja.appendChild(tema);
    caja.appendChild(boton("bts-rail-btn--abajo", "fa-angle-down", "Ir abajo del todo", function () {
      var h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      try { window.scrollTo({ top: h, behavior: "smooth" }); } catch (e) { window.scrollTo(0, h); }
    }));
    pintar();
    host.insertBefore(caja, host.firstChild);
    return true;
  }

  /* Barra lateral: enlaces propios (perfil, ambientación, registros) tras el de inicio.
     Si no conoce la dirección de Ambientación o Registros, la busca entre los enlaces de la página
     (categorías, subforos) y la recuerda. Para fijarlas a mano, rellena estas dos líneas. */
  var RAIL_URL_AMBIENTACION = "";   // ej. "/f2-ambientacion"
  var RAIL_URL_REGISTROS = "";      // ej. "/f5-registros"
  var RAIL_URL_MAPA = "";           // ej. "/h5-mapa" (página HTML del mapa); si se deja vacío busca un enlace llamado "Mapa"
  function enlacesRail() {
    var ul = document.querySelector("#page-header .navbar ul.linklist.navlinks");
    if (!ul) return false;
    if (ul.querySelector(".rail-propio")) return true;
    var ud = window._userdata, id = ud && +ud.user_id;
    var mem = {}; try { mem = JSON.parse(localStorage.getItem("bts-rail") || "{}") || {}; } catch (e) {}
    var hallar = function (clave, re) {
      var as = document.querySelectorAll("a[href]");
      for (var i = 0; i < as.length; i++) {
        if (as[i].closest && as[i].closest("#page-header .navbar")) continue;
        var h = as[i].getAttribute("href") || "";
        if (/^\/?[fcth]\d+/.test(h.replace(/^https?:\/\/[^\/]+/, "")) && re.test((as[i].textContent || "").trim())) {
          mem[clave] = h; try { localStorage.setItem("bts-rail", JSON.stringify(mem)); } catch (e) {}
          return h;
        }
      }
      return mem[clave] || "";
    };
    var items = [
      ["rail-perfil", id > 0 ? "/u" + id : "", "Mi perfil"],
      ["rail-mapa", RAIL_URL_MAPA || hallar("map", /^mapa/i), "Mapa"],
      ["rail-ambientacion", RAIL_URL_AMBIENTACION || hallar("amb", /ambientaci[oó]n/i), "Ambientación"],
      ["rail-registros", RAIL_URL_REGISTROS || hallar("reg", /^registros/i), "Registros"]
    ];
    var inicio = ul.querySelector('a.mainmenu[href="/"]'), ref = inicio && inicio.parentNode ? inicio.parentNode.nextSibling : ul.firstChild;
    items.forEach(function (it) {
      if (!it[1]) return;
      var li = document.createElement("li"), a = document.createElement("a");
      a.className = "mainmenu rail-propio " + it[0]; a.href = it[1]; a.title = it[2]; a.setAttribute("aria-label", it[2]);
      li.appendChild(a); ul.insertBefore(li, ref);
    });
    return true;
  }

  /* Alineación: el contenido (#main-content) y el pie se alinean con #startindex.
     Si algún contenedor de Foroactivo les añade un desplazamiento propio, se mide la
     diferencia y se compensa con --burnthesky-main-shift / --burnthesky-footer-shift. */
  function alinear() {
    var st = document.getElementById("startindex");
    if (!st || !st.getBoundingClientRect().width) return;
    var raiz = document.documentElement, objetivo = st.getBoundingClientRect().left;
    [["#main-content", "--burnthesky-main-shift"], ["#page-footer", "--burnthesky-footer-shift"]].forEach(function (par) {
      var el = document.querySelector(par[0]);
      if (!el || !el.getBoundingClientRect().width) return;
      var dif = objetivo - el.getBoundingClientRect().left;
      if (Math.abs(dif) < 1) return;
      var actual = parseFloat(raiz.style.getPropertyValue(par[1])) || 0;
      raiz.style.setProperty(par[1], (actual + dif) + "px");
    });
  }
  function programarAlineacion() {
    var n = 0;
    var tick = function () { alinear(); if (++n < 6) setTimeout(tick, 400); };
    tick();
    window.addEventListener("load", alinear);
    window.addEventListener("resize", function () { alinear(); });
  }

  function ordenarIndice() {
    var cont = document.getElementById("rstatscontainer");
    if (!cont) return true;                       /* no es el índice */
    var rdb = document.querySelector(".rdb");
    if (!rdb) return false;                       /* Database aún no existe */
    var st = document.querySelector(".rforumstats");
    if (st && st.parentNode === cont) {
      st.classList.add("rforumstats--arriba");
      cont.parentNode.insertBefore(st, cont);
    }
    if (rdb.parentNode !== cont) cont.appendChild(rdb);
    iconosGrupos(rdb);
    avatarNuevo();
    conectados48();
    estiloConectados();
    return true;
  }

  /* 2. Pestañas del perfil. Cambia aquí los nombres. */
  var PESTANAS = ["Perfil", "Red y lore", "Multicuentas y logbook"];
  function pestanasPerfil() {
    var root = document.getElementById("rperfil");
    if (!root) return true;                     /* no es un perfil */
    var cols = root.querySelector(".rperfil__cols");
    var top = root.querySelector(".rperfil__top");
    if (!cols || !top) return false;
    if (root.querySelector(".rperfil__tabs")) return true;

    var foot = root.querySelector(".rperfil__foot");
    var extra = document.getElementById("rperfil-extra");

    var bar = document.createElement("div");
    bar.className = "rperfil__tabs";
    bar.setAttribute("role", "tablist");

    var paneles = PESTANAS.map(function (n, i) {
      var p = document.createElement("div");
      p.className = "rperfil__panel" + (i ? " rperfil__panel--vacio" : "");
      p.setAttribute("role", "tabpanel");
      p.hidden = !!i;
      return p;
    });
    /* pestaña 1 = lo que ya había (columnas + pie + "Otros datos") */
    cols.parentNode.insertBefore(paneles[0], cols);
    paneles[0].appendChild(cols);
    if (foot) paneles[0].appendChild(foot);
    if (extra) paneles[0].appendChild(extra);
    var ref = paneles[0];
    for (var k = 1; k < paneles.length; k++) { ref.after(paneles[k]); ref = paneles[k]; }

    var botones = PESTANAS.map(function (n, i) {
      var b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "tab");
      b.textContent = n;
      b.className = "rperfil__tab" + (i ? "" : " is-on");
      b.setAttribute("aria-selected", i ? "false" : "true");
      b.addEventListener("click", function () {
        botones.forEach(function (x, j) {
          x.classList.toggle("is-on", j === i);
          x.setAttribute("aria-selected", j === i ? "true" : "false");
          paneles[j].hidden = j !== i;
        });
      });
      bar.appendChild(b);
      return b;
    });
    top.after(bar);
    return true;
  }

  function arrancar() { programarAlineacion(); esperar(herramientasRail, 80); esperar(enlacesRail, 80); esperar(ordenarIndice, 80); esperar(pestanasPerfil, 80); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
  else arrancar();
})();

