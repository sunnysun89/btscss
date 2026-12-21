/* ==========================================================================
   BTS todo-en-uno — pegar UNA vez en el gestor de Javascript, "En todas
   las páginas". Cada bloque lleva su propio guardián: solo corre donde
   tiene que correr. FUENTE ÚNICA: este archivo. Los js-*.js sueltos de la
   carpeta js/ son copias de cada bloque (cada cambio se aplica en los dos).
   Bloques (en este orden): banner, índice, temas, post, subforos, categorías, perfil, limpieza, ajustes, miembros, switcheroo, carrusel.
   ========================================================================== */

if (window.console) console.log("[BTS] bts.js cargado v1.9");
/* Arranque de banner + índice: Foroactivo ejecuta este script en <head>, antes
   de que existan <body>, #left y jQuery. No se arranca hasta que haya DOM y
   jQuery (espera hasta ~10 s). Los demás bloques traen su propia espera. */
(function () {
  function run() {
    var $ = window.jQuery;
    if (window.console) {
      var cs = getComputedStyle(document.documentElement);
      console.info("[BTS] CSS: " + (cs.getPropertyValue("--burnthesky-css").trim() || "SIN MARCA (el navegador tiene un CSS viejo en caché)") + " · hover (--burnthesky-ease) = " + cs.getPropertyValue("--burnthesky-ease").trim());
    }
/* --- js-banner.js --- */
(function(){
/* --- banner: solo si hay mural que mover --- */
if (!document.querySelector('#left #startindex')) return;
/* Banner: todas las páginas.
   Mueve el widget Banner (#startindex) a #rheader, rellena la ventana de
   Recent topics con los últimos temas, pone el nombre en la bienvenida, el
   copyright a icono y construye la lista de más activos.
   Requiere el widget "Banner" (plantillas/widget-mural.html) y el widget
   estándar de últimos temas dentro de #left.
   Cada bloque va en safe(): si uno falla, los demás siguen funcionando. */
jQuery(document).ready(function(){

  function safe(nombre, fn) {
    try { fn(); } catch (e) { if (window.console) console.warn("[BTS banner] " + nombre, e); }
  }

  safe("mover banner", function () {
    $("#rheader").replaceWith($("#left #startindex"));
  });

  /* ---- Recent topics ----------------------------------------------------
     Se usa el widget NATIVO de Foroactivo (ya trae los colores de grupo y su
     propio desplazamiento): se localiza y se coloca en el hueco .rsubsrecent
     de la ventana del mural. Se busca por id (#comments_scroll_div), por el
     título del módulo o, si no, por cualquier módulo de #left con enlaces a temas. */
  safe("recent topics", function () {
    var $slot = $("#mural .rsubsrecent").first();
    if (!$slot.length) return;

    var esTema = function (a) {
      var h = a.getAttribute("href") || "";
      return /\/t\d+[^\/]*(#\d+)?$/.test(h) && !$(a).closest(".h3").length;
    };
    var $src = $("#left #comments_scroll_div, #comments_scroll_div").not("#mural *").first();
    if (!$src.length) {
      $("#left .module").each(function () {
        var titulo = $(this).find(".h3").first().text().toLowerCase();
        if (/últimos temas|ultimos temas|últimos mensajes|ultimos mensajes|recent topics|latest topics|recent posts|latest posts/.test(titulo)) { $src = $(this); return false; }
      });
    }
    if (!$src.length) {
      $("#left .module").each(function () {
        if ($(this).find("a").filter(function () { return esTema(this); }).length >= 2) { $src = $(this); return false; }
      });
    }
    if (window.console) console.info("[BTS] recent topics: widget nativo " + ($src.length ? "encontrado" : "NO encontrado"));
    if (!$src.length) { $slot.replaceWith('<p class="rrecent__empty">Sin temas recientes.</p>'); return; }
    /* Se copia el contenido (con sus colores) y el widget original se queda donde está: al
       moverlo, su propio script de desplazamiento lo medía oculto y lo dejaba con alto 0. */
    /* el widget usa el plugin "marquee": se copia solo el contenido real (sin su envoltorio animado ni duplicados) */
    var $real = $src.find(".js-marquee").first();
    var $copia = $('<div class="rsubsrecent rrecent-nativo"></div>').html($real.length ? $real.html() : $src.html());
    /* el widget entrega todo seguido (título <br> imagen vacía + fecha y autor <br><br>): se
       reparte en un bloque por tema y se quita la imagen vacía (empty.gif) */
    (function () {
      var h = $copia.html().replace(/<img[^>]*empty\.gif[^>]*>/gi, "");
      var partes = h.split(/(?:<br\s*\/?>\s*){2,}/i).filter(function (x) { return x.replace(/&nbsp;|\s|<br\s*\/?>/gi, "") !== ""; });
      if (partes.length > 1 || /<br/i.test(h)) $copia.html(partes.map(function (x) { return '<div class="rrecent__it">' + x.replace(/^(?:\s|<br\s*\/?>)+/i, "") + "</div>"; }).join(""));
    })();
    $copia.find("[id]").removeAttr("id");
    /* el color de grupo va en línea (style="color:#…"); alguna hoja del foro lo anula con !important,
       así que se vuelve a poner con prioridad !important (y el <strong> de dentro lo hereda) */
    $copia.find("[style*='color']").each(function () {
      var c = this.style.color;
      if (c) this.style.setProperty("color", c, "important");
    });
    $copia.find("script").remove();
    if (window.console) console.info("[BTS] recent topics: " + $copia.find("a").length + " enlaces copiados; origen: " + $src.prop("tagName") + "#" + ($src.attr("id") || "") + " " + $src.width() + "x" + $src.height() + " · " + ($src.html() || "").slice(0, 260).replace(/\s+/g, " "));
    $slot.replaceWith($copia);

    /* Desplazamiento automático (SPEED = píxeles por segundo; se pausa con el ratón).
       Solo se mueve si la lista no cabe entera en la ventana; si cabe, no hace nada. */
    var SPEED = 28;
    var $pista = $('<div class="rrecent__track"></div>').append($copia.contents());
    $copia.append($pista);
    var anim = null;
    function medir() {
      if (anim) { anim.cancel(); anim = null; }
      $pista.children(".rrecent__dup").remove();
      $copia.off(".rscroll").removeClass("rrecent--on");
      var alto = $pista.outerHeight(), ventana = $copia.innerHeight();
      var mover = alto > ventana + 1;
      $copia.css("overflow-y", mover ? "hidden" : "auto");
      if (window.console) console.info("[BTS] scroll recent: lista " + alto + "px, ventana " + ventana + "px -> " + (mover ? "se mueve" : "no hace falta"));
      if (!mover || !$pista[0].animate) return;
      var $dup = $('<div class="rrecent__dup" aria-hidden="true"></div>').html($pista.html());
      $pista.append($dup);
      $copia.addClass("rrecent--on");
      anim = $pista[0].animate([{ transform: "translateY(0)" }, { transform: "translateY(-" + alto + "px)" }], { duration: alto / SPEED * 1000, iterations: Infinity });
      $copia.on("mouseenter.rscroll", function () { if (anim) anim.pause(); }).on("mouseleave.rscroll", function () { if (anim) anim.play(); });
    }
    medir();
    $(window).on("load", medir);
    setTimeout(medir, 1500);
  });

  safe("avatar", function () {
    if (document.querySelector('.mod-login-avatar') !== null) {
      $("#mural .rintro .ricon img").replaceWith($(".mod-login-avatar img"));
    }
    var avatar = $("#left .mod-login-avatar img");
    if (avatar.length == 0) avatar = '<img src="https://placehold.co/250x400" />';
    $("#mural .rmuralavatar img").replaceWith(avatar);
  });

  safe("copyright", function () {
    var legend = $("p.copyright strong a").text();
    $("p.copyright strong a").html('<i class="fa fa-gear" title="' + legend + '"></i>');
  });

  safe("bienvenida", function () {
    var nombre = $("#left .module .inner span.corners-top ~ div.h3 span strong").text();
    if (nombre) $("#mural .rwelcomesub span").text(nombre);
  });

  safe("más activos", function () {
    var activeUsersHtml = "";
    $("#left .module .inner").each(function () {
      var check1 = $(this).find("div.h3").text();
      var check2 = $(this).find("table").attr("summary");
      if (check2 != null && check1 == check2) {
        $(this).find("div.h3 ~ table > tbody > tr").each(function (index) {
          if ($(this).find("td > table").attr("title") != null) {
            activeUsersHtml += '<div class="ruser" title="' + $(this).find("td > table").attr("title").split("-")[0] + '">';
            activeUsersHtml += '<span>> ' + $(this).find("td > a").text() + '</span>';
            var percentage = parseInt($(this).find("td > table").attr("title").split("-")[1]);
            var accent = (index % 2 == 0) ? 2 : 1;
            activeUsersHtml += '<div><div style="background: linear-gradient(90deg, var(--accent' + accent + ') ' + percentage + '%, transparent ' + (percentage + 10) + '%);"></div></div>';
            activeUsersHtml += '</div>';
          }
        });
      }
      $("#mural .ractiveusers").html(activeUsersHtml);
    });
  });

});
})();
/* --- js-indice.js --- */
(function(){
/* --- índice: solo con bloque de estadísticas --- */
if (!document.querySelector('#rstatscontainer')) return;
/* Índice: solo para el índice.
   1) Reescribe las cifras de estadísticas con textos propios (en español).
   2) Mueve el widget de afiliados (#rneonfooter) a #rfooterreplace.
   3) Construye el panel DATABASE: pastillas + donut + tarjetas de grupos con
      hover (el donut resalta el grupo bajo el cursor).

   ANTES todo iba en un solo bloque y se rompía en la leyenda de grupos (esperaba
   la clase .gensmall); como el resto quedaba sin ejecutar, ni los textos ni el
   widget de afiliados llegaban a aplicarse. Ahora cada parte va en safe(). */
jQuery(document).ready(function(){

  function safe(nombre, fn) {
    try { fn(); } catch (e) { if (window.console) console.warn("[BTS índice] " + nombre, e); }
  }

  // textos de las estadísticas (editar aquí el idioma)
  var totalMessages  = "mensajes";
  var totalUsers     = "miembros registrados";
  var totalConnected = "récord de conectados";
  var lastRegistered = "Bienvenido a Burn The Sky,";

  /* ---- 1. Textos ---- */
  safe("mensajes", function () {
    var n = $("p.page-bottom.rtotalposts strong").text();
    $("p.page-bottom.rtotalposts").html("<strong>" + n + "</strong>" + totalMessages);
  });
  safe("usuarios", function () {
    var n = $("p.page-bottom.rtotalusers strong").text();
    $("p.page-bottom.rtotalusers").html("<strong>" + n + "</strong>" + totalUsers);
  });
  safe("récord", function () {
    var n = $("p.page-bottom.rrecordusers strong").text();
    var fecha = ($("p.page-bottom.rrecordusers").html().split("</strong>")[1] || "").split(" - ")[0];
    $("p.page-bottom.rrecordusers").html("<strong>" + n + "</strong>" + totalConnected + " " + fecha);
  });
  safe("último usuario", function () {
    /* se conserva el enlace (y su color de grupo), no solo el texto */
    var $s = $("p.rnewestuser > strong").first();
    var html = $s.html() || $s.text();
    $("p.rnewestuser").html("<em>" + lastRegistered + "</em><br /><strong>" + html + "</strong>");
  });
  safe("en línea", function () {
    var $t = $("#rstatscontainer .ruserstats");
    if ($t.length) $t.html($t.html().replace("::", "<br />"));
  });

  /* ---- 2. Afiliados ---- */
  safe("afiliados", function () {
    if ($("#rneonfooter").length) $("#rfooterreplace").replaceWith($("#rneonfooter"));
  });

  /* ---- 3. Panel DATABASE ---- */
  safe("database", function () {
    var $leg = $("#rstatscontainer .rgroupleg");
    var enlaces = $leg.find("a").filter(function () {
      return /\/g\d+/.test(this.getAttribute("href") || "") || /\d/.test(this.getAttribute("title") || "");
    });
    if (!enlaces.length) return;

    /* CONFIGURACIÓN
       APARTE .......... grupos que van FUERA de la rosca, como casillas bajo
                         las estadísticas (nombre en minúsculas, en este orden).
       ADMIN_EN_GRUPOS . otros grupos de la rosca donde también está la cuenta
                         admin (u1): se les resta 1 miembro. Las claves son las
                         letras de las clases (s, a, b, c, d, e, v) y missing. */
    var APARTE = ["authority", "missing"];
    var ADMIN_EN_GRUPOS = ["missing", "s", "a", "b", "c", "d", "e", "v"];
    /* La clave de un grupo es su letra de clase; se reconoce "S", "Clase S",
       "S - Excepcional"... Si el grupo no es una clase, la clave es su nombre. */
    var letraDe = function (nombre) {
      var t = nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
      var m = t.match(/^(?:clase |class )?([sabcdev])(?: |$)/);
      if (m) return m[1];
      var mapa = { excepcional: "s", superior: "a", avanzado: "b", limitado: "c", entrenamiento: "d", revelado: "e", villano: "v" };
      for (var k in mapa) if (t.indexOf(k) > -1) return mapa[k];
      return t;
    };

    var todos = [];
    enlaces.each(function () {
      var $a = $(this);
      var nombre = $a.text().replace(/[\[\]]/g, "").trim();
      if (!nombre) return;
      var m = ($a.attr("title") || "").match(/:\s*(\d+)/);
      var n = m ? parseInt(m[1], 10) : 0;
      var $c = $a.find("[style*='color']").first();
      if (!$c.length) $c = $a;
      var rgb = ($c.css("color") || "").match(/\d+(\.\d+)?/g) || [150, 150, 150];
      var clave = letraDe(nombre);
      if ($.inArray(clave, ADMIN_EN_GRUPOS) > -1) n = Math.max(0, n - 1);
      todos.push({ clave: clave, nombre: nombre.slice(0, 24), n: n, href: $a.attr("href") || "#", r: +rgb[0], g: +rgb[1], b: +rgb[2] });
    });
    if (!todos.length) return;

    var grupos = [], aparte = [], total = 0;
    $.each(todos, function (i, g) {
      if ($.inArray(g.clave, APARTE) > -1) aparte.push(g);
      else { grupos.push(g); total += g.n; }
    });
    aparte.sort(function (x, y) { return $.inArray(x.clave, APARTE) - $.inArray(y.clave, APARTE); });
    if (!grupos.length) return;

    var base = total > 0 ? total : grupos.length;
    var col = function (g, a) { return "rgba(" + g.r + "," + g.g + "," + g.b + "," + a + ")"; };
    /* El donut usa variables --a0..--a11 (opacidad de cada porción) registradas
       con @property en el CSS: así el atenuado al pasar el ratón se ANIMA con
       la misma velocidad de los demás hovers, en vez de cambiar de golpe. */
    var pintar = function () {
      var acc = 0, partes = [];
      $.each(grupos, function (i, g) {
        var pct = (total > 0 ? g.n : 1) / base * 100;
        var c = "rgba(" + g.r + "," + g.g + "," + g.b + ",var(--a" + Math.min(i, 11) + ", 1))";
        partes.push(c + " " + acc.toFixed(2) + "% " + (acc + pct).toFixed(2) + "%");
        acc += pct;
      });
      return "conic-gradient(" + partes.join(", ") + ")";
    };
    var atenuar = function ($d, activo) {
      for (var k = 0; k < Math.min(grupos.length, 12); k++) {
        $d[0].style.setProperty("--a" + k, activo === null || activo === k ? "1" : "0.18");
      }
    };

    var posts  = $("p.page-bottom.rtotalposts strong").text() || "";
    var users  = $("p.page-bottom.rtotalusers strong").text() || "";
    var newest = $("p.rnewestuser strong").text() || "";

    var tarjetas = "";
    $.each(grupos, function (i, g) {
      var pct = Math.round((total > 0 ? g.n : 0) / base * 100);
      tarjetas +=
        '<a class="rdb__g" data-i="' + i + '" href="' + g.href + '" style="--g:' + col(g, 1) + ';--g-soft:' + col(g, 0.12) + ';--g-glow:' + col(g, 0.45) + '">' +
        '<span class="rdb__gname">' + $("<i>").text(g.nombre).html() + '</span>' +
        '<b class="rdb__gcount">' + g.n + '</b>' +
        '<span class="rdb__gbar"><i style="width:' + pct + '%"></i></span></a>';
    });

    var apartes = "";
    $.each(aparte, function (i, g) {
      apartes +=
        '<a class="rdb__g rdb__g--apart" href="' + g.href + '" style="--g:' + col(g, 1) + ';--g-soft:' + col(g, 0.12) + ';--g-glow:' + col(g, 0.45) + '">' +
        '<span class="rdb__gname">' + $("<i>").text(g.nombre).html() + '</span>' +
        '<b class="rdb__gcount">' + g.n + '</b>' +
        '<span class="rdb__gbar"><i style="width:100%"></i></span></a>';
    });

    var $rdb = $(
      '<div class="rdb"><div class="rdb__bar"><span class="rdb__title">Database</span>' +
      '<span class="rdb__pill">Total episodios <b>' + posts + '</b></span>' +
      '<span class="rdb__pill">Población <b>' + users + '</b></span>' +
      '<span class="rdb__pill">Último <b>' + $("<i>").text(newest).html() + '</b></span></div>' +
      '<div class="rdb__cols"><div class="rdb__donut"><div class="rdb__dtxt"><b>' + total + '</b><span>miembros</span></div></div>' +
      '<div class="rdb__groups">' + tarjetas + '</div></div>' +
      '<p class="rdb__legal">Burn The Sky y todo su contenido pertenecen a sus administradores y miembros. Prohibida su reproducción total o parcial.</p></div>'
    );

    var $donut = $rdb.find(".rdb__donut"), $txt = $rdb.find(".rdb__dtxt");
    var ref = $txt.html(), cambio = null;
    $donut.css("background", pintar());
    atenuar($donut, null);

    /* el texto del centro se cambia con un fundido corto (nunca más lento que el hover) */
    var decir = function (html) {
      clearTimeout(cambio);
      $txt.css("opacity", 0);
      cambio = setTimeout(function () { $txt.html(html).css("opacity", 1); }, 180);
    };

    $rdb.find(".rdb__g")
      .on("mouseenter focus", function () {
        var i = +$(this).attr("data-i"), g = grupos[i];
        atenuar($donut, i);
        decir("<b>" + g.n + "</b><span>" + $("<i>").text(g.nombre).html() + " · " + Math.round((total > 0 ? g.n : 0) / base * 100) + "%</span>");
      })
      .on("mouseleave blur", function () {
        atenuar($donut, null);
        decir(ref);
      });

    /* grupos aparte: bajo los demás grupos de la ventana Database */
    if (apartes) {
      var $ap = $('<div class="rdb__apart"></div>').html(apartes);
      $rdb.find(".rdb__cols").after($ap);   /* debajo de los demás grupos, separados por una línea */
    }

    $("#rstatscontainer").before($rdb).addClass("rdb-ready");
  });

});
})();

  }
  function esperar(n) {
    if (window.jQuery && document.body) { run(); return; }
    if (n > 0) setTimeout(function () { esperar(n - 1); }, 50);
    else if (window.console) console.warn("[BTS] jQuery o <body> no disponibles; banner e índice no arrancan.");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { esperar(200); });
  else esperar(200);
})();
/* --- js-temas.js --- */
(function(){
/* --- temas: solo con posts o editor --- */
/* Las comprobaciones se hacen con el DOM listo: si el script carga en la cabecera, aún no existe nada. */
function btsRun(){
if (!document.querySelector('.post') && !document.querySelector('.sceditor-container')) return;
/* Temas: solo para los temas.
   Campos de perfil con clase slugificada, color del autor como
   --user-color del post, portada e icono del perfil en el banner del post.
   CONFIGURACIÓN arriba del todo. Si cambias los nombres de los campos
   "icon" o "post cover", cámbialos también aquí abajo. */
!function() {


	/*
	 * CONFIGURACIÓN
	 */
	const settings = {
		semicolon: false, // Mostrar dos puntos (:) después del título del campo.
		cleanUp: true, // Eliminar HTML del título del campo que añade colores.
		scrollAvatar: false,
	},



	slugify = str => {
        const from = 'àáäâãåăæçèéëêǵḧìíïîḿńǹñòóöôœøṕŕßśșțùúüûǘẃẍÿź·/_,:;',
        to = 'aaaaaaaaceeeeghiiiimnnnooooooprssstuuuuuwxyz------',
        reg = new RegExp(from.split('').join('|'), 'g');

        return str.trim().toLowerCase()
        		.replace(/\s+/g, '-')
        		.replace(reg, c => to.charAt(from.indexOf(c)))
        		.replace(/&/g, '-and-')
        		.replace(/[^\w\-]+/g, '')
                .replace(/\-\-+/g, '-')
                .replace(/^-+/, '')
                .replace(/-+$/, '');
    },

    hideSemicolon = (label, name) => {
        if (label.firstElementChild)
            label.lastChild.remove();
        else
            label.textContent = name;
    },

    main = _ => {

    	document.querySelectorAll('.postprofile-field').forEach(p => {
    		const labelcontainer = p.querySelector('.postprofile-field-label'),
    		label = labelcontainer.querySelector('.label'),
            name = label.textContent.replace(/ *: *$/, '');

    		p.classList.add('postprofile-field-' + slugify(name));

    		if (settings.cleanUp) {
    			labelcontainer.textContent = settings.semicolon ? name + ': ' : name;
    		} else if (!settings.semicolon) {
                hideSemicolon(label, name)
    		}
    	});

	$(".post").each(function( index ) {
          let color = $(this).find(".rtopicuser strong").css("color");
          $(this).get(0).style.setProperty("--user-color", color);
          if($(this).find(".postprofile .postprofile-field-post-cover img").length > 0)
          	$(this).find(".rtopicbgimg img").replaceWith($(this).find(".postprofile .postprofile-field-post-cover img"));
          if($(this).find(".postprofile .postprofile-field-icon img").length > 0)
          	$(this).find(".rprofileicon img").replaceWith($(this).find(".postprofile .postprofile-field-icon img"));
          $(this).find(".postprofile-field-post-cover span.postprofile-field-label").css("display", "none");

          let elementPosition = $(this).find('.postprofile a > img').offset();

          let nextPosition = $('.post').eq(index + 1);
          if(nextPosition.length == 0)
            nextPosition = $(".noprint").offset();
          else
            nextPosition = nextPosition.offset();

          if(settings.scrollAvatar) {
            $(window).scroll(function(){
                    if($(window).scrollTop() + 120 > elementPosition.top
                      && $(window).scrollTop() + 600 < nextPosition.top){
                        $('.postprofile').eq(index).addClass("fixedAvatar");
                    } else {
                        $('.postprofile').eq(index).removeClass("fixedAvatar");
                    }
            });
          }
        });

    };

    document.addEventListener('DOMContentLoaded', main);
}();

/* Respuesta rápida en negro: el iframe WYSIWYG es otro documento y el CSS no
   lo alcanza, así que se le inyecta el estilo al cargar (mismo origen, vale).
   Tres pasadas porque el editor se crea tarde. */
function btsDarkEditor() {
  try {
    document.querySelectorAll(".sceditor-container iframe").forEach(function (fr) {
      try {
        var d = fr.contentDocument || (fr.contentWindow && fr.contentWindow.document);
        if (!d || d.getElementById("bts-ed")) return;
        var s = d.createElement("style");
        s.id = "bts-ed";
        s.textContent = "html,body{background:#0d0d0d!important;color:#ebebeb!important;}" +
          "body{font:13px/1.75 Arial,Helvetica,sans-serif;padding:12px;}" +
          "a{color:#e52222;}blockquote{background:#090909;border:1px solid #1d1d1d;border-left:2px solid #c51515;color:#9a9a9a;}" +
          "pre,.codebox{background:#050505;border:1px solid #1d1d1d;color:#cfcfcf;}";
        d.head.appendChild(s);
      } catch (e) {}
    });
  } catch (e) {}
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", function () {
    btsDarkEditor();
    setTimeout(btsDarkEditor, 1500);
    setTimeout(btsDarkEditor, 4000);
  });
} else {
  btsDarkEditor();
  setTimeout(btsDarkEditor, 1500);
  setTimeout(btsDarkEditor, 4000);
}

}
if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", btsRun); } else { btsRun(); }
})();
/* --- js-post.js --- */
/* Mensajes de los temas: reparte los campos de perfil en la tarjeta.
   - Icono (campo "Icono") -> a la derecha del cuadro del nombre.
   - Frase y Poder -> debajo del avatar.
   - Implantes, Inventario y Medallero -> ventana de tres columnas debajo
     del mensaje, con el estilo del perfil.
   - Popularidad y Autocontrol (0-100) -> barras bajo el poder.
   - Perfil, Mensaje privado, Playlist/OST, Expediente, Baúl, Red social,
     Búsqueda, Móvil/localizador y Más -> botones bajo el avatar (los de los
     campos usan el enlace que escribe el usuario; si el campo está vacío,
     no hay botón).
   - Panel al pasar el ratón por el avatar: solo Edad, Orientación sexual,
     Estado sentimental, Alias, Apodos, Ocupación, Facción, Alianza y
     Ubicación, y solo los que el usuario rellena.
   - En el perfil: botones con iconos, enlaces bajo el avatar, y bajo el
     banner: rango, estadísticas, Poder perfil, su detalle y las barras.
     Frase bajo el título; imagen del aliado al final de la columna central.
   - Botones del mensaje (citar, editar, borrar...) -> iconos Capucciicons
     (hoja tempcf.css en la cabecera) y botones Responder / Nuevo tema.
   - Lo demás queda en el panel que aparece al pasar el ratón por el avatar.
   No depende de js-temas.js: calcula sus propias clases a partir del nombre
   del campo. Un campo se reconoce si su nombre (sin tildes ni mayúsculas)
   CONTIENE alguna de estas palabras; cámbialas aquí si usas otras.
   Si un campo no existe o está vacío, se muestra un hueco apagado (se puede
   ocultar con --burnthesky-post-empty: none en el CSS).
   En la consola (F12) aparece "[BTS] post: campos ..." con los nombres que
   encuentra, para comprobar que coinciden. */
!function () {
  var CLAVES = {
    icono:  ['icono120'],                          // campo "Icono120" (exacto: no se confunde con "Icono56")
    frase:  ['frase-post', 'frase-mensaje'],      // campo "Frase post" (y "Imagen post" va debajo, ver más abajo)
    poder:  ['poder-mensaje', 'poder-post'],      // campo "Poder mensajes"
    inv:    ['inventario', 'objeto', 'item'],
    med:    ['medall', 'insignia'],
    pop:    ['popularidad'],
    auto:   ['autocontrol'],
    conf:   ['confianza'],                         // campo "Confianza en el gobierno" (0-100)
    oculto: ['cover', 'portada', 'icono90', 'icono56']
  };

  function slug(t) {
    return (t || '').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function nombre(f) {
    var l = f.querySelector('.postprofile-field-label');
    return l ? l.textContent.replace(/\s*:\s*$/, '').trim() : '';
  }
  function es(f, claves) {
    var s = slug(nombre(f));
    return claves.some(function (c) { return s.indexOf(c) !== -1; });
  }
  function vacio(f) {
    var c = f && f.querySelector('.postprofile-field-content');
    return !c || (!c.querySelector('img') && !c.textContent.replace(/\s+/g, '').length);
  }
  /* ESPACIOS Y SALTOS DE LÍNEA DEL TEXTO DE LOS MENSAJES
     Los mensajes usan white-space: pre-line (sección 60 del CSS), así que cada Enter del editor se ve como un salto.
     Eso mismo hace que los Enter que quedan ENTRE etiquetas de una tablilla (HTML en varias líneas) abran huecos.
     Esta función los limpia SIN tocar el texto escrito: quita los saltos que solo separan bloques, los de justo después
     de abrir o antes de cerrar un bloque, y el salto real que va pegado detrás de un <br> (para que no cuente doble).
     Sirve con cualquier tablilla (propia o de otro foro) y con texto libre sin <p> ni <li>. */
  function limpiaSaltos(raiz) {
    if (!raiz || raiz.getAttribute('data-bts-ws')) return;
    raiz.setAttribute('data-bts-ws', '1');
    function bloque(e) {
      if (!e || e.nodeType !== 1) return false;
      var d = window.getComputedStyle(e).display;
      return d !== 'inline' && d !== 'inline-block' && d !== 'inline-flex' && d !== 'inline-grid' && d !== 'contents' && d !== 'none';
    }
    function vecino(n, dir) { var x = n[dir]; while (x && x.nodeType === 8) x = x[dir]; return x; }
    var tw = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null, false), lista = [], n;
    while ((n = tw.nextNode())) lista.push(n);
    lista.forEach(function (t) {
      var par = t.parentNode;
      if (!par || (par.closest && par.closest('pre, code, textarea, script, style, .codebox'))) return;
      var v = t.nodeValue;
      if (v.indexOf('\n') < 0) return;
      var prev = vecino(t, 'previousSibling'), next = vecino(t, 'nextSibling');
      var antes = prev ? (prev.nodeType === 1 && (bloque(prev) || prev.nodeName === 'BR')) : bloque(par),
          despues = next ? bloque(next) : bloque(par);
      if (prev && prev.nodeName === 'BR') v = v.replace(/^[ \t]*\n/, '');
      else if (antes) v = v.replace(/^[ \t\n]*\n[ \t]*/, '');
      if (despues) v = v.replace(/[ \t]*\n[ \t\n]*$/, '');
      else if (next && next.nodeName === 'BR') v = v.replace(/[ \t]*\n[ \t]*$/, '');
      if (v === t.nodeValue) return;
      if (!v.replace(/\s+/g, '').length && (antes || despues)) par.removeChild(t); else t.nodeValue = v;
    });
  }


  /* Tablillas genéricas (.big .btw .bphone .bgos .bbaul .bmood): quita lo que Foroactivo mete entre las piezas al guardar el mensaje
     (saltos <br> y textos vacíos o con &nbsp;). En una rejilla o en una columna flex cada uno de esos restos ocupa un hueco y
     descuadra la tablilla (celdas vacías, separaciones enormes). El texto de los .__txt no se toca. */
  function limpiaTablillas(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    var tabs = raiz.querySelectorAll('.big, .btw, .bphone, .bgos, .bbaul, .bmood, .bpost, .bstory, .blike, .btab--pestanas');
    function enLinea(x) { return x && x.nodeType === 1 && x.nodeName !== 'BR' && /^inline/.test(window.getComputedStyle(x).display); }
    for (var i = 0; i < tabs.length; i++) {
      var tw = document.createTreeWalker(tabs[i], NodeFilter.SHOW_TEXT, null, false), lista = [], n;
      while ((n = tw.nextNode())) lista.push(n);
      lista.forEach(function (t) {
        var par = t.parentNode;
        if (!par || /[^\s\u00a0]/.test(t.nodeValue)) return;
        if (par.closest && par.closest('[class*="__txt"], .btab__desc, .btab__t, .bdlg__caja, pre, code')) return;
        var d = window.getComputedStyle(par).display;
        if (/flex|grid/.test(d) || !(enLinea(t.previousSibling) && enLinea(t.nextSibling))) par.removeChild(t);
      });
      var brs = tabs[i].querySelectorAll('br');
      for (var k = 0; k < brs.length; k++) if (!brs[k].closest('[class*="__txt"], .btab__desc, .btab__t, .bdlg__caja')) brs[k].parentNode.removeChild(brs[k]);
    }
  }


  /* Vídeos en las tablillas de Instagram/X: un enlace .mp4 / .mov / .webm (de catbox.moe, imgur, etc.) puesto dentro de
     .bpost__media, .bstory__media, .btw__media o .big__grid se convierte en un reproductor que toma el ancho y el alto del propio vídeo.
     También sirve cualquier enlace con la clase "bvid". Si el navegador no puede reproducirlo (p. ej. un .mov en Firefox) se deja el enlace.
     Además activa el corazón de "me gusta" (.bpost__like y .bstory__like), que solo cambia en la pantalla de quien lo pulsa. */
  function activaVideos(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    var enlaces = raiz.querySelectorAll('a.bvid, .bpost__media a, .bstory__media a, .btw__media a, .big__grid a');
    for (var i = 0; i < enlaces.length; i++) (function (a) {
      if (a.getAttribute('data-bts-vid')) return;
      var h = a.getAttribute('href') || '';
      if (!/\.(mp4|mov|m4v|webm|gifv)([?#]|$)/i.test(h) && !a.classList.contains('bvid')) return;
      a.setAttribute('data-bts-vid', '1');
      var src = h.replace(/\.gifv([?#]|$)/i, '.mp4$1');
      var historia = a.closest('.bstory'), cont = a.parentNode;
      var v = document.createElement('video');
      v.className = 'bvid-video'; v.setAttribute('data-bts-vid', '1');
      v.preload = 'metadata'; v.playsInline = true; v.setAttribute('playsinline', '');
      v.src = src + (/#/.test(src) ? '' : '#t=0.1');
      if (historia) { v.muted = true; v.loop = true; } else v.controls = true;
      v.addEventListener('loadedmetadata', function () {
        if (historia && v.videoWidth && v.videoHeight) historia.style.setProperty('--bs-ar', v.videoWidth + ' / ' + v.videoHeight);
      });
      v.addEventListener('error', function () {
        if (!v.parentNode) return;
        a.classList.add('bvid-error'); if (!a.textContent.trim()) a.textContent = 'Abrir vídeo';
        v.parentNode.replaceChild(a, v);
        if (historia) { historia.classList.remove('bstory--vid', 'playing'); var x = historia.querySelectorAll('.bstory__play, .bstory__snd'); for (var q = 0; q < x.length; q++) x[q].parentNode.removeChild(x[q]); }
      });
      cont.replaceChild(v, a);
      if (historia) {
        historia.classList.add('bstory--vid');
        var play = document.createElement('button'); play.type = 'button'; play.className = 'bstory__play'; play.setAttribute('aria-label', 'Reproducir');
        play.innerHTML = '<i class="fa-solid fa-play"></i>';
        var snd = document.createElement('button'); snd.type = 'button'; snd.className = 'bstory__snd'; snd.setAttribute('aria-label', 'Sonido');
        snd.innerHTML = '<i class="fa-solid fa-volume-xmark"></i>';
        historia.appendChild(play); historia.appendChild(snd);
        var barra = historia.querySelector('.bstory__bar span');
        historia.addEventListener('click', function (e) {
          if (e.target.closest('.bstory__snd')) { v.muted = !v.muted; snd.firstChild.className = v.muted ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-volume-high'; return; }
          if (e.target.closest('.bstory__like, a')) return;
          if (v.paused) v.play(); else v.pause();
        });
        v.addEventListener('play', function () { historia.classList.add('playing'); });
        v.addEventListener('pause', function () { historia.classList.remove('playing'); });
        v.addEventListener('timeupdate', function () { if (barra && v.duration) barra.style.width = (100 * v.currentTime / v.duration).toFixed(1) + '%'; });
      }
    })(enlaces[i]);
    if (!window.__btsVideoUnico) {
      window.__btsVideoUnico = true;
      document.addEventListener('play', function (e) {
        var todos = document.querySelectorAll('video[data-bts-vid]');
        for (var k = 0; k < todos.length; k++) if (todos[k] !== e.target && !todos[k].paused) todos[k].pause();
      }, true);
      document.addEventListener('click', function (e) {
        var c = e.target.closest && e.target.closest('.bpost__like, .bstory__like');
        if (!c) return;
        var on = c.classList.toggle('on');
        c.classList.toggle('fa-solid', on); c.classList.toggle('fa-regular', !on);
      });
    }
  }

  function hueco(box, texto) {
    box.classList.add('vacio');
    box.textContent = texto;
    box.style.display = '';
  }


  var MIN_CASILLAS = 6;   // casillas mínimas por columna (las que faltan salen como hexágonos vacíos)

  function esImplante(f, n) {
    var s = slug(nombre(f));
    if (s.indexOf('implante') === -1) return false;
    var re = n === 1 ? /(^|-)(0?1|i|uno)$/ : /(^|-)(0?2|ii|dos)$/;
    return re.test(s);
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt) e.textContent = txt;
    return e;
  }
  function implante(c, etiqueta) {
    var h = el('div', 'rimp'), ico = el('div', 'rimp__ico'), txt = el('div', 'rimp__txt');
    txt.appendChild(el('span', 'rimp__n', etiqueta));
    var cont = c && c.querySelector('.postprofile-field-content');
    if (c && !vacio(c)) {
      var im = cont.querySelector('img');
      if (im) ico.appendChild(im.cloneNode(true)); else ico.className += ' is-blank';
      var resto = cont.cloneNode(true);
      Array.prototype.forEach.call(resto.querySelectorAll('img'), function (x) { x.parentNode.removeChild(x); });
      var d = el('span', 'rimp__d'); d.innerHTML = resto.innerHTML.trim() || 'Instalado';
      txt.appendChild(d); h.className += ' is-on';
    } else {
      ico.className += ' is-blank';
      txt.appendChild(el('span', 'rimp__d', 'Sin implante'));
    }
    h.appendChild(ico); h.appendChild(txt);
    return h;
  }
  /* ---- Premios nativos de Foroactivo -> medallero ---------------------------
     El sistema de premios inserta <div class="module awards_module"> con un
     <div class="award" style="--award-image: url('...')"> por premio (el título y la
     descripción van en .award_tooltiptext). Aquí se leen, se ocultan los módulos
     originales y cada premio pasa a ser una casilla del Medallero, con su nombre
     y descripción al pasar el ratón. Se suman a las imágenes del campo "Medallero". */
  function premiosDe(raiz) {
    var out = [], mods = raiz.querySelectorAll('.awards_module');
    Array.prototype.forEach.call(mods, function (m) {
      Array.prototype.forEach.call(m.querySelectorAll('.award'), function (a) {
        var st = a.getAttribute('style') || '', mm = st.match(/--award-image:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
        var im = a.querySelector('img'), src = mm ? mm[1] : (im ? im.getAttribute('src') : '');
        if (!src) return;
        var tt = a.querySelector('.award_tooltiptext_title'), tip = a.querySelector('.award_tooltiptext');
        var titulo = tt ? tt.textContent.trim() : '';
        var desc = tip ? tip.textContent.replace(titulo, '').replace(/\s+/g, ' ').trim() : '';
        out.push({ src: src, titulo: titulo, desc: desc });
      });
      m.setAttribute('data-bts-prem', '1');
    });
    return out;
  }
  function casillaPremio(p) {
    var c = el('div', 'rslot is-on rpremio'), im = document.createElement('img');
    im.src = p.src; im.alt = p.titulo || 'Premio'; im.loading = 'lazy';
    c.title = (p.titulo || 'Premio') + (p.desc ? ' — ' + p.desc : '');
    c.appendChild(im);
    return c;
  }
  /* Perfil: las casillas del medallero que js-perfil ya montó */
  function premiosPerfil() {
    var raiz = document.getElementById('rperfil');
    if (!raiz) return;
    var grid = raiz.querySelector('[data-slot="medallero"]');
    var mods = document.querySelectorAll('.awards_module:not([data-bts-prem])');
    if (!grid || !mods.length) return;
    var lista = [];
    Array.prototype.forEach.call(mods, function (m) { lista = lista.concat(premiosDe(m.parentNode ? m.parentNode : document)); });
    lista = lista.filter(function (p, i, arr) { return arr.findIndex(function (q) { return q.src === p.src && q.titulo === p.titulo; }) === i; });
    lista.forEach(function (p) {
      var hueco = grid.querySelector('.rslot:not(.is-on)');
      var c = casillaPremio(p);
      if (hueco) hueco.parentNode.replaceChild(c, hueco); else grid.appendChild(c);
    });
    try { console.log('[BTS] perfil: premios →', lista.length); } catch (e) {}
  }

  /* Nombres de ítem: en el campo se escribe  [img]url[/img] Nombre  y el texto que
     sigue a cada imagen (hasta la siguiente imagen o salto de línea) pasa a ser el
     nombre que se ve al pasar el ratón por la casilla. */
  function nombresDeImagenes(cont) {
    var out = [], actual = null;
    (function rec(n) {
      Array.prototype.forEach.call(n.childNodes, function (h) {
        if (h.nodeType === 3) { if (actual) actual.t += h.nodeValue; }
        else if (h.nodeType === 1) {
          if (h.tagName === 'BR') { actual = null; }
          else if (h.tagName === 'IMG') { actual = { img: h, t: '' }; out.push(actual); }
          else if (h.querySelector && h.querySelector('img') && h.tagName !== 'A') rec(h);
          else if (h.tagName === 'A' && h.querySelector('img')) { actual = { img: h.querySelector('img'), t: '' }; out.push(actual); }
          else if (actual) actual.t += h.textContent;
        }
      });
    })(cont);
    out.forEach(function (o) { o.t = o.t.replace(/\s+/g, ' ').trim(); });
    return out;
  }
  function rejilla(c, extra) {
    var g = el('div', 'rinv__grid'), n = 0;
    var cont = c && c.querySelector('.postprofile-field-content');
    if (cont) {
      var noms = nombresDeImagenes(cont);
      Array.prototype.forEach.call(cont.querySelectorAll('img'), function (img) {
        var cas = el('div', 'rslot is-on'), a = img.closest ? img.closest('a') : null;
        cas.appendChild((a && cont.contains(a) ? a : img).cloneNode(true));
        var o = noms.filter(function (x) { return x.img === img; })[0];
        if (o && o.t) { cas.title = o.t; cas.setAttribute('data-nombre', o.t); }
        g.appendChild(cas); n++;
      });
    }
    (extra || []).forEach(function (p) { g.appendChild(casillaPremio(p)); n++; });
    for (var i = n; i < Math.max(MIN_CASILLAS, Math.ceil(n / 6) * 6); i++) {
      var e = el('div', 'rslot'); e.setAttribute('aria-hidden', 'true'); g.appendChild(e);
    }
    return g;
  }
  /* Ventana "Inventario y medallero": tres columnas (implantes, inventario,
     medallero), como en el perfil. Sin título en la cabecera. */
  function ventana(f, prem) {
    var w = el('div', 'rinv'), cols = el('div', 'rinv__cols');
    w.appendChild(el('div', 'rinv__head'));
    var b1 = el('section', 'rinv__box rinv__box--imp'), b2 = el('section', 'rinv__box'), b3 = el('section', 'rinv__box');
    b1.appendChild(el('h3', '', 'Implantes'));
    var im = el('div', 'rinv__implants');
    im.appendChild(implante(f.imp1, 'Implante 01')); im.appendChild(implante(f.imp2, 'Implante 02'));
    b1.appendChild(im);
    b2.appendChild(el('h3', '', 'Inventario')); b2.appendChild(rejilla(f.inv));
    b3.appendChild(el('h3', '', 'Medallero'));  b3.appendChild(rejilla(f.med, prem));
    cols.appendChild(b1); cols.appendChild(b2); cols.appendChild(b3);
    w.appendChild(cols);
    return w;
  }

  /* Barras de porcentaje bajo el avatar (campos "Popularidad" y "Autocontrol":
     el usuario escribe un número del 0 al 100, con o sin %). */
  var BARRAS = [['pop', 'Popularidad', ['popularidad']], ['auto', 'Autocontrol', ['autocontrol']], ['conf', 'Confianza en el gobierno', ['confianza']]];
  function porcentaje(c) {
    var t = c ? (c.querySelector('.postprofile-field-content') || c).textContent : '';
    var m = t.replace(',', '.').match(/\d+(\.\d+)?/);
    var n = m ? parseFloat(m[0]) : 0;
    return Math.max(0, Math.min(100, n));
  }
  function barras(f) {
    var box = el('div', 'rbars');
    BARRAS.forEach(function (b) {
      var p = porcentaje(f[b[0]]), fila = el('div', 'rbar');
      fila.appendChild(el('span', 'rbar__l', b[1]));
      var tr = el('div', 'rbar__track'), fl = el('div', 'rbar__fill');
      fl.style.width = '0'; fl.textContent = p + '%';
      tr.appendChild(fl); fila.appendChild(tr);
      fila.title = b[1] + ': ' + p + '%';
      box.appendChild(fila);
      setTimeout(function () { fl.style.width = p + '%'; }, 60);
    });
    return box;
  }


  /* ---- Botones del mensaje con iconos Capucciicons ------------------------
     Reconoce cada botón por su enlace, su texto o su imagen (aunque js-botones
     ya lo haya cambiado por un texto) y le pone un icono "cp-". */
  var ICONO_BTN = {
    thanks: ['cp-heart-o', 'Agradecer'], quote: ['cp-quote', 'Citar'],
    multi:  ['cp-add-o', 'Multicita'],  edit:  ['cp-edit-o', 'Editar'],
    del:    ['cp-trash-o', 'Borrar'],   ip:    ['cp-globe-o', 'Ver IP'],
    report: ['cp-flag-o', 'Reportar']
  };
  function tipoBoton(a, li) {
    var im = a.querySelector('img');
    var t = ((a.getAttribute('href') || '') + ' ' + (im ? (im.className + ' ' + (im.alt || '') + ' ' + (im.title || '')) : '') +
             ' ' + a.textContent + ' ' + (li ? li.className : '') + ' ' + (a.id || '') + ' ' + (a.className || '')).toLowerCase();
    if (/multiquote|multicit/.test(t)) return 'multi';
    if (/mode=quote|icon_quote|citar|\bcita\b/.test(t)) return 'quote';
    if (/editpost|icon_edit|editar/.test(t)) return 'edit';
    if (/mode=delete|icon_delete|apagar|borrar|eliminar/.test(t)) return 'del';
    if (/mode=ip|icon_ip|ver ip|\bip\b/.test(t)) return 'ip';
    if (/report|denunc|icon_report/.test(t)) return 'report';
    if (/thank|agradec|gracias/.test(t)) return 'thanks';
    return null;
  }
  function iconosPost() {
    var lis = document.querySelectorAll('.postbody ul.profile-icons li');
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i], a = li.querySelector('a');
      if (!a || a.getAttribute('data-bts-ico')) continue;
      var tipo = tipoBoton(a, li);
      if (!tipo) continue;
      var d = ICONO_BTN[tipo];
      a.setAttribute('data-bts-ico', tipo);
      a.className += ' rbtn rbtn--' + tipo;
      a.setAttribute('title', a.getAttribute('title') || d[1]);
      a.setAttribute('aria-label', d[1]);
      a.innerHTML = '<i class="cp ' + d[0] + '" aria-hidden="true"></i><span class="rbtn__t">' + d[1] + '</span>';
    }
  }

  /* Responder / Nuevo tema / Bloqueado: botones de texto con icono. Las
     imágenes nativas (sprites) no se veían con el tema oscuro. */
  function botonesTema() {
    var as = document.querySelectorAll('.buttons a, .topic-actions a.rbtn-src');
    for (var i = 0; i < as.length; i++) {
      var a = as[i];
      if (a.getAttribute('data-bts-main') || a.closest('.profile-icons')) continue;
      var im = a.querySelector('img'), rt = a.querySelector('.rtopicbutton');
      if (!im && !rt) continue;
      var cls = ((im ? im.className : '') + ' ' + (a.getAttribute('href') || '')).toLowerCase();
      var txt = (im ? (im.alt || im.title || '') : rt.textContent).trim();
      var l = (txt + ' ' + cls).toLowerCase(), icono, tipo;
      if (/reply|respond|mode=reply/.test(l)) { icono = 'cp-chat-bubble-o'; tipo = 'reply'; txt = txt || 'Responder'; }
      else if (/lock|bloquead|cerrad/.test(l)) { icono = 'cp-lock-o'; tipo = 'locked'; txt = txt || 'Tema bloqueado'; }
      else if (/newtopic|nuevo|new|i_post|mode=post/.test(l)) { icono = 'cp-edit-o'; tipo = 'new'; txt = txt || 'Nuevo tema'; }
      else if (/msg_newpost|privmsg|mensaje/.test(l)) { icono = 'cp-envelope-o'; tipo = 'pm'; txt = txt || 'Nuevo mensaje'; }
      else continue;
      a.setAttribute('data-bts-main', tipo);
      a.className += ' rbtn-main rbtn-main--' + tipo;
      a.setAttribute('aria-label', txt);
      a.innerHTML = '<i class="cp ' + icono + '" aria-hidden="true"></i><span>' + txt + '</span>';
    }
  }


  /* ---- Botones de contacto bajo el avatar: perfil, mensaje privado y playlist ---- */
  function esPlaylist(f) {
    var sl = slug(nombre(f));
    return /(^|-)(playlist|ost)(-|$)/.test(sl);
  }
  function urlDe(f) {
    var cont = f && (f.querySelector('.postprofile-field-content') || f);
    if (!cont) return '';
    var a = cont.querySelector('a[href]');
    var u = a ? a.getAttribute('href') : (cont.textContent.match(/https?:\/\/[^\s<>"']+/) || [''])[0];
    return /^https?:\/\//i.test(u || '') ? u : '';
  }

  /* Campos que se convierten en botón (enlace). Orden = orden de los botones. */
  var EXTRAS = [
    ['expediente', /(^|-)expediente(-|$)/,                    'cp-folder-o',    'Expediente'],
    ['baul',       /(^|-)baul(-|$)/,                          'cp-briefcase-o', 'Baúl'],
    ['red',        /(^|-)(red-social|redes-sociales|redes)(-|$)/, 'cp-share',   'Red social'],
    ['busqueda',   /(^|-)busqueda(-|$)/,                      'cp-search',      'Búsqueda'],
    ['movil',      /(^|-)(movil|localizador)(-|$)/,           'cp-smartphone',  'Móvil / localizador'],
    ['mas',        /^mas$/,                                   'cp-more',        'Más']
  ];
  function tipoExtra(f) {
    var sl = slug(nombre(f));
    for (var i = 0; i < EXTRAS.length; i++) if (EXTRAS[i][1].test(sl)) return EXTRAS[i][0];
    return null;
  }

  /* Datos del panel del avatar (solo los que el usuario rellena, en este orden) */
  var DATOS = [
    [/^edad$/, 'Edad'], [/^alias/, 'Alias'], [/apodo/, 'Apodos'],
    [/nacionalidad|lugar.*nacimiento/, 'Lugar de nacimiento / Nacionalidad'], [/ocupacion|profesion/, 'Ocupación'],
    [/sentimental|estado-civil/, 'Estado sentimental'], [/economic/, 'Nivel económico'], [/orientacion/, 'Orientación sexual'],
    [/afiliacion|faccion/, 'Afiliación'], [/alianza/, 'Alianza'], [/ubicacion|residencia/, 'Ubicación'],
    [/faceclaim|played-by|face-claim/, 'Faceclaim']
  ];
  function panelDatos(campos) {
    var filas = [];
    DATOS.forEach(function (d) {
      for (var i = 0; i < campos.length; i++) {
        var c = campos[i];
        if (!d[0].test(slug(nombre(c))) || vacio(c)) continue;
        var cont = c.querySelector('.postprofile-field-content');
        var fila = el('div', 'rdato'); fila.title = d[1];
        var v = el('span', 'rdato__v'); v.innerHTML = cont.innerHTML;
        fila.appendChild(v); filas.push(fila);
        return;
      }
    });
    return filas;
  }

  function botonContacto(tipo, href, texto, icono, ext) {
    var a = el('a', 'rcbtn rcbtn--' + tipo);
    a.href = href; a.title = texto; a.setAttribute('aria-label', texto);
    if (ext) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    a.innerHTML = '<i class="cp ' + icono + '" aria-hidden="true"></i><span class="rcbtn__t">' + texto + '</span>';
    return a;
  }
  function contactos(post, playlist, extras) {
    var box = post.querySelector('.rcontactfields');
    if (!box || box.getAttribute('data-bts-ct')) return;
    box.setAttribute('data-bts-ct', '1');
    var perfil = '', mp = '', as = box.querySelectorAll('a[href]');
    for (var i = 0; i < as.length; i++) {
      var t = (as[i].getAttribute('href') + ' ' + as[i].innerHTML + ' ' + (as[i].title || '')).toLowerCase();
      if (!mp && /privmsg|fa-envelope|icon_pm|mensaje priv|enviar mensaje/.test(t)) mp = as[i].getAttribute('href');
      else if (!perfil && /\/u\d+|viewprofile|fa-user|icon_profile|perfil/.test(t)) perfil = as[i].getAttribute('href');
    }
    box.innerHTML = '';
    if (perfil) box.appendChild(botonContacto('perfil', perfil, 'Ver perfil', 'cp-user', false));
    if (mp) box.appendChild(botonContacto('mp', mp, 'Enviar mensaje privado', 'cp-envelope-o', false));
    var u = urlDe(playlist);
    if (u) box.appendChild(botonContacto('playlist', u, 'Playlist / OST', 'cp-music-note', true));
    EXTRAS.forEach(function (d) {
      for (var k = 0; k < (extras || []).length; k++) {
        if (extras[k].t !== d[0]) continue;
        var url = urlDe(extras[k].f);
        if (url) box.appendChild(botonContacto(d[0], url, d[3], d[2], true));
        break;
      }
    });
    if (!box.firstChild) box.style.display = 'none';
  }


  /* ---- Perfil de usuario: botones con iconos y datos bajo el avatar ----
     Lee los campos volcados por la plantilla (#rperfil-campos) y reparte:
     enlaces -> botones, Popularidad/Autocontrol -> barras, Poderes -> línea.
     Sustituye al cuadro "Otros datos" (que se oculta por CSS). */
  var PF_ACC = [
    [/mode=email|mailto|email/, 'cp-envelope-alt-o', 'Enviar correo'],
    [/privmsg|mode=post/,       'cp-envelope-o',     'Enviar mensaje privado'],
    [/mode=editprofile|editar/, 'cp-edit-o',         'Editar perfil'],
    [/search/,                  'cp-chat-bubble-o',  'Buscar sus mensajes']
  ];
  /* ---- HTML y CSS escritos por el usuario en campos "zona de texto" ----------
     Foroactivo escapa el HTML de los campos de perfil: el usuario escribe
     <div style="..."> y el foro lo muestra como texto. Aquí se lee ese texto, se
     interpreta en un documento inerte (DOMParser) y se reconstruye SOLO con
     etiquetas, atributos y propiedades CSS permitidos. No hay scripts, ni
     posiciones fijas/absolutas, ni @import. Los <style> se acotan a su campo y
     las clases se renombran con el prefijo "u-" (.caja -> .u-caja).
     Si el campo no contiene etiquetas, se muestra tal cual (BBCode normal).
     Campos que lo usan: Curiosidades, Cronología, Detalle poder y Aliado (descripción). */
  var HTML_OK = /^(div|span|p|br|b|strong|i|em|u|s|del|small|sub|sup|h[1-6]|ul|ol|li|blockquote|hr|a|img|table|thead|tbody|tr|td|th|center|mark|code|pre|details|summary|figure|figcaption|style)$/;
  var CSS_OK = /^(color|background(-(color|image|size|position|repeat|clip))?|border(-(top|right|bottom|left))?(-(color|style|width|radius))?|border-radius|margin(-(top|right|bottom|left))?|padding(-(top|right|bottom|left))?|font(-(family|size|style|weight|variant))?|text-(align|decoration|transform|indent|shadow)|letter-spacing|word-spacing|line-height|width|height|(min|max)-(width|height)|display|flex(-(direction|wrap|grow|shrink|basis|flow))?|grid(-(template(-(columns|rows|areas))?|column|row|gap|area|auto-flow))?|gap|row-gap|column-gap|align-(items|content|self)|justify-(content|items|self)|opacity|box-shadow|transform|transform-origin|transition(-(property|duration|timing-function|delay))?|filter|cursor|list-style(-type)?|vertical-align|white-space|word-break|overflow-wrap|object-fit|object-position|float|clear|outline(-(color|style|width|offset))?|text-overflow|aspect-ratio|mix-blend-mode)$/;
  var contadorHtml = 0;

  function cssValorOk(v) {
    if (/expression|javascript|behavior|binding|@import|[<>\\]/i.test(v)) return false;
    var m, re = /url\(\s*(['"]?)([^'")]*)\1\s*\)/gi;
    while ((m = re.exec(v))) if (!/^https:\/\//i.test(m[2])) return false;
    return !/url\(/i.test(v.replace(re, ''));
  }
  function cssDecl(estilo) {
    var out = '';
    for (var i = 0; i < estilo.length; i++) {
      var p = estilo[i], v = estilo.getPropertyValue(p);
      if (CSS_OK.test(p) && cssValorOk(v)) out += p + ':' + v + ';';
    }
    return out;
  }
  function textoDe(n) {
    if (n.nodeType === 3) return n.nodeValue;
    if (n.nodeType !== 1) return '';
    var t = n.nodeName.toLowerCase();
    if (t === 'br') return '\n';
    if (t === 'a' && n.getAttribute('href')) return n.getAttribute('href');
    var s = ''; for (var c = n.firstChild; c; c = c.nextSibling) s += textoDe(c);
    return s;
  }
  function escalaSelector(sel, id) {
    return sel.split(',').map(function (x) {
      x = x.trim();
      if (!x || /[{}@<>;\\]/.test(x)) return '';
      x = x.replace(/\.(-?[_a-zA-Z][\w-]*)/g, '.u-$1');
      return '[data-rh="' + id + '"] ' + x;
    }).filter(Boolean).join(',');
  }
  function hojaEstilos(css, id) {
    var out = '';
    try {
      var hoja = new CSSStyleSheet(); hoja.replaceSync(css);
      Array.prototype.forEach.call(hoja.cssRules, function (r) {
        if (r.type !== 1) return;
        var d = cssDecl(r.style), s = escalaSelector(r.selectorText, id);
        if (d && s) out += s + '{' + d + '}';
      });
    } catch (e) {}
    return out;
  }
  function limpia(nodo, destino, estilos, id) {
    for (var c = nodo.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { destino.appendChild(document.createTextNode(c.nodeValue)); continue; }
      if (c.nodeType !== 1) continue;
      var t = c.nodeName.toLowerCase();
      if (/^(script|iframe|object|embed|noscript|template|svg|math|form|input|button|textarea|select|link|meta|base|audio|video)$/.test(t)) continue;   /* se descarta con su contenido */
      if (!HTML_OK.test(t)) { limpia(c, destino, estilos, id); continue; }   /* etiqueta no permitida: se conserva el texto */
      if (t === 'style') { estilos.push(hojaEstilos(c.textContent, id)); continue; }
      var n = document.createElement(t);
      var st = cssDecl(c.style || {}); if (st) n.setAttribute('style', st);
      var cl = (c.getAttribute('class') || '').split(/\s+/).filter(function (x) { return /^[\w-]+$/.test(x); }).map(function (x) { return 'u-' + x; }).join(' ');
      if (cl) n.className = cl;
      ['title', 'alt', 'width', 'height', 'colspan', 'rowspan', 'align'].forEach(function (a) { if (c.hasAttribute(a)) n.setAttribute(a, c.getAttribute(a)); });
      if (t === 'a') {
        var h = c.getAttribute('href') || '';
        if (/^(https?:\/\/|mailto:|#)/i.test(h)) { n.setAttribute('href', h); n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer'); }
      }
      if (t === 'img') {
        var sr = c.getAttribute('src') || '';
        if (/^https:\/\//i.test(sr)) { n.setAttribute('src', sr); n.setAttribute('loading', 'lazy'); } else continue;
      }
      limpia(c, n, estilos, id);
      destino.appendChild(n);
    }
  }
  /* Devuelve el HTML a mostrar para un campo (.rpf-c / .postprofile-field-content). */
  function htmlUsuario(campo) {
    if (!campo) return '';
    var txt = textoDe(campo);
    if (!/<\/?[a-z][^>]*>/i.test(txt)) return campo.innerHTML;
    var doc = new DOMParser().parseFromString('<body>' + txt + '</body>', 'text/html');
    var id = ++contadorHtml, estilos = [], caja = document.createElement('div');
    caja.className = 'rhtml'; caja.setAttribute('data-rh', id);
    limpia(doc.body, caja, estilos, id);
    if (estilos.join('')) { var st = document.createElement('style'); st.textContent = estilos.join(''); caja.insertBefore(st, caja.firstChild); }
    return caja.outerHTML;
  }

  /* Lista de fichas: un campo normal = una ficha; un campo plural ("Relaciones",
     "Multicuentas") = una ficha por línea (separadas por salto de línea). */
  function fichasDe(campos) {
    var out = [];
    campos.forEach(function (c) {
      if (!c.getAttribute('data-plural')) { out.push(leerFicha(c)); return; }
      var grupos = [document.createElement('div')];
      for (var n = c.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 1 && n.nodeName.toLowerCase() === 'br') grupos.push(document.createElement('div'));
        else grupos[grupos.length - 1].appendChild(n.cloneNode(true));
      }
      grupos.forEach(function (g) { if (g.querySelector('img') || g.textContent.trim()) out.push(leerFicha(g)); });
    });
    return out;
  }

  /* Carrusel lateral: envuelve una fila con scroll horizontal y le añade flechas ‹ › */
  function carrusel(fila, itemSel) {
    var wrap = el('div', 'rmulti-wrap');
    var bp = el('button', 'rmulti__arrow rmulti__arrow--prev', '‹'), bn = el('button', 'rmulti__arrow rmulti__arrow--next', '›');
    bp.type = bn.type = 'button'; bp.setAttribute('aria-label', 'Anterior'); bn.setAttribute('aria-label', 'Siguiente');
    function paso(d) { var it = fila.querySelector(itemSel); fila.scrollBy({ left: d * ((it ? it.offsetWidth : 150) + 14), behavior: 'smooth' }); }
    bp.addEventListener('click', function () { paso(-1); });
    bn.addEventListener('click', function () { paso(1); });
    function act() {
      bp.hidden = fila.scrollLeft < 4;
      bn.hidden = fila.scrollLeft + fila.clientWidth >= fila.scrollWidth - 4;
    }
    fila.addEventListener('scroll', act);
    window.addEventListener('resize', act);
    if (window.ResizeObserver) new ResizeObserver(act).observe(fila);
    wrap.appendChild(bp); wrap.appendChild(fila); wrap.appendChild(bn);
    setTimeout(act, 300);
    return wrap;
  }

  var PESTANAS = ['Perfil', 'Red y lore', 'Multicuentas y logbook'];   // nombres de las pestañas del perfil
  var MIN_REL = 6, MIN_MULTI = 3;     // casillas mínimas (las que faltan salen con imagen placeholder)
  var IMG_RE = /\.(png|jpe?g|gif|webp|svg|avif)(\?|#|$)|placehold\.co|imgur|postimg|i\.ibb/i;

  /* Pestañas: si js-ajustes.js ya las creó se reutilizan; si no, se crean aquí igual. */
  function pestanas(raiz) {
    var top = raiz.querySelector('.rperfil__top'), cols = raiz.querySelector('.rperfil__cols');
    var bar = raiz.querySelector('.rperfil__tabs');
    if (!bar && top && cols) {
      bar = el('div', 'rperfil__tabs'); bar.setAttribute('role', 'tablist');
      var foot = raiz.querySelector('.rperfil__foot'), extra = document.getElementById('rperfil-extra');
      var ps = PESTANAS.map(function (n, i) {
        var p = el('div', 'rperfil__panel'); p.setAttribute('role', 'tabpanel'); p.hidden = !!i; return p;
      });
      cols.parentNode.insertBefore(ps[0], cols); ps[0].appendChild(cols);
      if (foot) ps[0].appendChild(foot);
      if (extra) ps[0].appendChild(extra);
      var ref = ps[0]; for (var k = 1; k < ps.length; k++) { ref.parentNode.insertBefore(ps[k], ref.nextSibling); ref = ps[k]; }
      var bs = PESTANAS.map(function (n, i) {
        var b = el('button', 'rperfil__tab' + (i ? '' : ' is-on'), n); b.type = 'button'; b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', i ? 'false' : 'true');
        b.addEventListener('click', function () {
          bs.forEach(function (x, j) { x.classList.toggle('is-on', j === i); x.setAttribute('aria-selected', j === i ? 'true' : 'false'); ps[j].hidden = j !== i; });
        });
        bar.appendChild(b); return b;
      });
      top.parentNode.insertBefore(bar, top.nextSibling);
    }
    var paneles = raiz.querySelectorAll('.rperfil__panel');
    var botones = bar ? bar.querySelectorAll('.rperfil__tab') : [];
    for (var i = 0; i < botones.length; i++) if (PESTANAS[i]) botones[i].textContent = PESTANAS[i];
    for (var j = 0; j < paneles.length; j++) paneles[j].classList.remove('rperfil__panel--vacio');
    return paneles;
  }

  /* Ventana con la cabecera de tres puntos (igual que Inventario y medallero) */
  function ventanaPf(titulo) {
    var w = el('section', 'rperfil__win');
    w.appendChild(el('div', 'rinv__head', titulo));
    return w;
  }

  /* Lee un campo de ficha: imagen + nombre + descripcion (+ enlace). Formato libre:
     [img]url[/img] Nombre | Descripción breve | https://enlace */
  function leerFicha(c) {
    var d = { img: '', nombre: '', desc: '', link: '' };
    var t = c.cloneNode(true);
    var im = t.querySelector('img'); if (im) d.img = im.getAttribute('src') || '';
    Array.prototype.forEach.call(t.querySelectorAll('a[href]'), function (a) {
      var h = a.getAttribute('href') || '';
      if (/^https?:\/\//i.test(h)) { if (!d.img && IMG_RE.test(h) && !a.textContent.trim()) d.img = h; else if (!d.link) d.link = h; }
      if (a.querySelector('img') || /^https?:\/\//i.test(a.textContent.trim())) a.parentNode.removeChild(a);
    });
    Array.prototype.forEach.call(t.querySelectorAll('img'), function (i) { i.parentNode.removeChild(i); });
    Array.prototype.forEach.call(t.querySelectorAll('br,p,div'), function (b) { b.parentNode.insertBefore(document.createTextNode('\n'), b); });
    var partes = t.textContent.split(/\s*\|\s*|\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var resto = [];
    partes.forEach(function (x) {
      if (/^https?:\/\/\S+$/i.test(x)) { if (!d.img && IMG_RE.test(x)) d.img = x; else if (!d.link) d.link = x; }
      else resto.push(x);
    });
    d.nombre = resto[0] || ''; d.desc = resto.slice(1).join(' · ');
    return d;
  }

  /* ---- Paleta del perfil según el grupo del usuario --------------------------
     El color del grupo (el de su nombre en el foro) se toma, por orden, de:
       1. el propio perfil: un enlace a /uNN con color en línea (listas de conectados, etc.)
       2. una búsqueda de sus mensajes (/search?search_author=...), donde su nombre sale
          con el color de su grupo
       3. el mapa GRUPOS_PERFIL de abajo (por id de usuario), si quieres fijarlo a mano
     A partir de ese color se calculan el acento, su versión clara y oscura, el brillo y
     dos colores de apoyo, y se aplican SOLO dentro de #rperfil. Sin color de grupo (o con
     un gris/blanco/negro) se queda la paleta normal. En la consola: "[BTS] perfil: grupo → …". */
  var GRUPOS_PERFIL = {};   // ej. { 12: '#7ac1ff' }  (id de usuario → color)
  var COLORES_NEUTROS = /^(#?(fff(fff)?|000(000)?)|rgb\(\s*(0,\s*0,\s*0|255,\s*255,\s*255)\s*\))$/i;

  function aRgb(c) {
    c = (c || '').trim();
    var m = c.match(/^#([0-9a-f]{3})$/i); if (m) { var h = m[1]; return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]; }
    m = c.match(/^#([0-9a-f]{6})$/i); if (m) return [parseInt(m[1].substr(0, 2), 16), parseInt(m[1].substr(2, 2), 16), parseInt(m[1].substr(4, 2), 16)];
    m = c.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i); if (m) return [+m[1], +m[2], +m[3]];
    return null;
  }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) {
      s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    function f(t) { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    return s ? [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(function (x) { return Math.round(x * 255); }) : [l, l, l].map(function (x) { return Math.round(x * 255); });
  }
  function hex(r) { return '#' + r.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }

  function colorEnlace(doc, id) {
    var re = new RegExp('(^|/)u' + id + '(?!\\d)'), as = doc.querySelectorAll('a[href]');
    for (var i = 0; i < as.length; i++) {
      var h = as[i].getAttribute('href') || '';
      if (!re.test(h.split('?')[0].split('#')[0]) && !new RegExp('[?&]u=' + id + '(?!\\d)').test(h)) continue;
      var cands = [as[i]].concat(Array.prototype.slice.call(as[i].querySelectorAll('[style*="color"], font[color]')));
      for (var k = 0; k < cands.length; k++) {
        var c = (cands[k].style && cands[k].style.color) || cands[k].getAttribute('color') || '';
        if (c && aRgb(c) && !COLORES_NEUTROS.test(c)) return c;
      }
    }
    return '';
  }

  /* ---- Clases del foro (los grupos) ------------------------------------------
     Los grupos del foro SON las clases: S, A, B y C (escala de poder) y D, E y V
     (clases administrativas: en entrenamiento, no revelado y villano). El grupo de
     un usuario se reconoce por el color de su nombre, igual que la paleta, así que
     el color de cada grupo en el panel debe ser el de esta tabla (y el de
     js-miembros). Sale en el hueco "Clase" del perfil. */
  var CLASES = [
    ['S', 'Excepcional', '#D6AD68', 'S · Excepcional'], ['A', 'Superior', '#C77B55', 'A · Superior'],
    ['B', 'Avanzado', '#B77AC4', 'B · Avanzado'], ['C', 'Limitado', '#72A995', 'C · Limitado'],
    ['D', 'En entrenamiento', '#9290D4', 'D · En entrenamiento'], ['E', 'No revelado', '#8DB2B5', 'E · No revelado'],
    ['V', 'Villano', '#C85B70', 'V · Villano'],
    ['Authority', 'Staff', '#571919', 'Authority · Staff'], ['Missing', 'Ausente', '#9296AA', 'Missing · Ausente']
  ];
  function claseDeColor(color) {
    var a = aRgb(color), mejor = null, dist = 1e9;
    if (!a) return null;
    CLASES.forEach(function (c) {
      var b = aRgb(c[2]), d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
      if (d < dist) { dist = d; mejor = c; }
    });
    return dist <= 30 ? mejor : null;
  }
  function rellenaClase(raiz) {
    var cl = (raiz.getAttribute('data-bts-clase') || '').split('|');
    if (!cl[0]) return;
    var ccEl = raiz.querySelector('.rperfil__cat-c');
    if (ccEl) ccEl.textContent = cl[0].length === 1 ? 'Clase ' + cl[0] : cl[0];
    var t = raiz.querySelector('[data-slot="clase"], [data-slot="rango"]');
    if (!t) return;
    var v = t.querySelector('.rtile__v'), l = t.querySelector('.rtile__l');
    if (v) v.textContent = cl[1];
    if (l) l.textContent = 'Clase';
    t.classList.remove('is-empty'); t.setAttribute('data-clase', cl[0]);
  }
  function ponClase(raiz, color) {
    var c = claseDeColor(color);
    if (!c) return;
    raiz.setAttribute('data-bts-clase', c[0] + '|' + c[3]);
    rellenaClase(raiz);
  }

  function aplicaPaleta(raiz, color, fuente, callado) {
    var rgb = aRgb(color); if (!rgb) return;
    ponClase(raiz, color);
    var hsl = rgb2hsl(rgb[0], rgb[1], rgb[2]);
    if (hsl[1] < .12 || hsl[2] > .93 || hsl[2] < .07) return;      /* gris, blanco o negro: se queda el tema */
    var h = hsl[0], s = Math.min(.85, Math.max(.35, hsl[1]));
    var base = hsl2rgb(h, s, .6), vivid = hsl2rgb(h, Math.min(.9, s + .05), .74), dark = hsl2rgb(h, s * .8, .3);
    var a2 = hsl2rgb(h + 40, s * .85, .76), a3 = hsl2rgb(h - 35, s * .85, .78);
    var rv = vivid.join(', '), st = raiz.style;
    var v = {
      '--burnthesky-red': hex(base), '--burnthesky-red-vivid': hex(vivid), '--burnthesky-red-dark': hex(dark),
      '--burnthesky-red-ghost': 'rgba(' + rv + ', .32)', '--burnthesky-red-ghost-2': 'rgba(' + rv + ', .16)',
      '--burnthesky-red-glow': 'rgba(' + rv + ', .38)', '--burnthesky-red-wash': 'rgba(' + rv + ', .07)',
      '--burnthesky-accent-rgb': rv, '--burnthesky-accent-2': hex(a2), '--burnthesky-accent-3': hex(a3),
      '--burnthesky-dot-1': hex(vivid), '--burnthesky-dot-2': hex(a3), '--burnthesky-dot-3': hex(a2),
      '--burnthesky-glow': '0 10px 34px rgba(' + rv + ', .14)', '--burnthesky-glow-hover': '0 12px 36px rgba(' + rv + ', .26)',
      '--burnthesky-soft-bg': 'linear-gradient(145deg, rgba(' + rv + ', .06), rgba(' + a2.join(', ') + ', .04) 60%, transparent)'
    };
    for (var k in v) st.setProperty(k, v[k]);
    raiz.setAttribute('data-bts-grupo', color);
    if (!callado) { try { console.log('[BTS] perfil: grupo →', color, '(' + fuente + ')'); } catch (e) {} }
  }

  function paletaPerfil(raiz) {
    var m = location.pathname.match(/\/u(\d+)(?!\d)/) || location.search.match(/[?&]u=(\d+)/);
    var id = m ? m[1] : '';
    if (!id) { try { console.log('[BTS] perfil: no encuentro el id del usuario en la URL'); } catch (e) {} return; }
    if (GRUPOS_PERFIL[id]) { aplicaPaleta(raiz, GRUPOS_PERFIL[id], 'GRUPOS_PERFIL'); return; }
    var guardado = ''; try { guardado = sessionStorage.getItem('bts-gc-' + id) || ''; } catch (e) {}
    if (guardado) { aplicaPaleta(raiz, guardado, 'caché'); return; }
    var c = colorEnlace(document, id);
    if (c) { try { sessionStorage.setItem('bts-gc-' + id, c); } catch (e) {} aplicaPaleta(raiz, c, 'enlace en esta página'); return; }
    var nombre = ((raiz.querySelector('[data-bind="usuario"]') || {}).textContent || '').trim();
    if (!nombre) { var al = raiz.querySelector('.rperfil__alias'); nombre = al ? al.textContent.trim() : ''; }
    if (!nombre || !window.fetch) return;
    fetch('/search?search_author=' + encodeURIComponent(nombre) + '&show_results=posts', { credentials: 'same-origin' })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var doc = new DOMParser().parseFromString(t, 'text/html');
        var col = colorEnlace(doc, id);
        if (col) { try { sessionStorage.setItem('bts-gc-' + id, col); } catch (e) {} aplicaPaleta(raiz, col, 'búsqueda de sus mensajes'); }
        else { try { console.log('[BTS] perfil: no encontré el color del grupo de', nombre, '(id ' + id + '). Puedes fijarlo en GRUPOS_PERFIL.'); } catch (e) {} }
      }).catch(function () {});
  }

  function perfil() {
    var raiz = document.getElementById('rperfil');
    if (!raiz || raiz.getAttribute('data-bts-pf')) return;
    raiz.setAttribute('data-bts-pf', '1');

    /* botones de acción (buscar, editar, mensaje privado, correo) con icono */
    var as = raiz.querySelectorAll('.rperfil__actions a, .rperfil__contact a');
    for (var i = 0; i < as.length; i++) {
      var a = as[i];
      var t = ((a.getAttribute('href') || '') + ' ' + (a.title || '') + ' ' + a.innerHTML).toLowerCase();
      for (var k = 0; k < PF_ACC.length; k++) {
        if (!PF_ACC[k][0].test(t)) continue;
        a.className += ' rcbtn';
        a.title = PF_ACC[k][2]; a.setAttribute('aria-label', PF_ACC[k][2]);
        a.innerHTML = '<i class="cp ' + PF_ACC[k][1] + '" aria-hidden="true"></i><span class="rcbtn__t">' + PF_ACC[k][2] + '</span>';
        break;
      }
    }

    /* campos del perfil */
    var f = {}, extras = [], catsoc = null, playlist = null, poderes = null, detalle = null, aliado = null, aliadoDesc = null, apodos = null, curiosidades = null, cronologia = null, relaciones = [], multis = [], ooc = [];
    var rpf = raiz.querySelectorAll('#rperfil-campos .rpf');
    try { console.log('[BTS] perfil: campos →', Array.prototype.map.call(rpf, function (r) { var l0 = r.querySelector('.rpf-l'); return l0 ? slug(l0.textContent) : '?'; }).join(', ')); } catch (e0) {}
    for (var j = 0; j < rpf.length; j++) {
      var l = rpf[j].querySelector('.rpf-l'), c = rpf[j].querySelector('.rpf-c');
      if (!l || !c) continue;
      var sl = slug(l.textContent.replace(/\s*:\s*$/, '').replace(/\*/g, ''));
      var ex = null;
      for (var e = 0; e < EXTRAS.length; e++) if (EXTRAS[e][1].test(sl)) ex = EXTRAS[e][0];
      if (ex) extras.push({ t: ex, f: c });
      else if (/(^|-)(playlist|ost)(-|$)/.test(sl)) playlist = c;
      else if (/categoria.*(social|popularidad)/.test(sl)) { catsoc = c; /* categoría social: va a la derecha, frente al alias */ }
      else if (/popularidad/.test(sl)) f.pop = c;
      else if (/autocontrol/.test(sl)) f.auto = c;
      else if (/confianza/.test(sl)) f.conf = c;
      else if (/aliad[oa].*descripcion|descripcion.*aliad[oa]/.test(sl)) aliadoDesc = c;
      else if (/(detalle|descripcion|explicacion).*poder|poder.*(detalle|descripcion|explicacion)/.test(sl)) detalle = c;
      else if (/aliad[oa].*(imagen|img)|(imagen|img).*aliad[oa]/.test(sl)) aliado = c;
      else if (/^poder-perfil|^poder(es)?$|^habilidades?$/.test(sl)) poderes = c;
      else if (/^apodos?$/.test(sl)) apodos = c;
      else if (/curiosid|curioso|trivia|secretos?$|notas-ocultas/.test(sl)) curiosidades = c;
      else if (/^cronologia/.test(sl)) cronologia = c;
      else if (/^(relacion|vinculo)/.test(sl)) { if (/^(relaciones|vinculos)$/.test(sl)) c.setAttribute('data-plural', '1'); relaciones.push(c); }
      else if (/^(multicuenta|alter|cuenta)/.test(sl)) { if (/^(multicuentas|alters|cuentas)$/.test(sl)) c.setAttribute('data-plural', '1'); multis.push(c); }
      else if (/^ooc(-|$)/.test(sl)) ooc.push({ l: l.textContent.replace(/\s*:\s*$/, '').replace(/^\s*ooc\s*[-:·]?\s*/i, '').trim() || 'OOC', c: c });
    }

    /* ---------- estructura en pestañas ---------- */
    var paneles = pestanas(raiz);
    var cols = raiz.querySelector('.rperfil__cols');
    var col = raiz.querySelector('.rperfil__avatar'), main = raiz.querySelector('.rperfil__main'),
        side = raiz.querySelector('.rperfil__side');
    function q1(s) { return raiz.querySelector(s); }
    function quita(n) { if (n && n.parentNode) n.parentNode.removeChild(n); return n; }

    /* ===== PESTAÑA 1 · columna izquierda ===== */
    if (col) {
      var rk = quita(q1('.rperfil__rank'));           /* el rango del foro pasa a la columna derecha */
      var box = el('div', 'rcontactfields rpf-bajo');
      var u = urlDe(playlist);
      if (u) box.appendChild(botonContacto('playlist', u, 'Playlist / OST', 'cp-music-note', true));
      EXTRAS.forEach(function (d) {
        for (var q2 = 0; q2 < extras.length; q2++) {
          if (extras[q2].t !== d[0]) continue;
          var url = urlDe(extras[q2].f);
          if (url) box.appendChild(botonContacto(d[0], url, d[3], d[2], true));
          break;
        }
      });
      if (box.firstChild) col.appendChild(box);

      /* navegación rápida: MP, mis mensajes, temas en los que participó, temas abiertos... */
      var acts = q1('.rperfil__actions');
      if (acts) {
        var todos = Array.prototype.slice.call(acts.querySelectorAll('a'));
        function por(re) { for (var z = 0; z < todos.length; z++) if (re.test(todos[z].title || '')) return todos[z]; return null; }
        var mp = por(/privado/i), bus = por(/buscar/i), mail = por(/correo/i), edit = por(/editar/i);
        var seq = [mp, bus];
        if (bus && bus.getAttribute('href')) {
          var h = bus.getAttribute('href');
          var conRes = function (v) { return /show_results=/.test(h) ? h.replace(/show_results=\w+/, 'show_results=' + v) : h + (/\?/.test(h) ? '&' : '?') + 'show_results=' + v; };
          var part = document.createElement('a'); part.href = conRes('topics');
          var abi = document.createElement('a'); abi.href = conRes('topics') + '&search_fields=firstpost';
          [[part, 'cp-chat-bubble-o', 'Temas en los que participó'], [abi, 'cp-add-o', 'Temas abiertos']].forEach(function (d) {
            d[0].className = 'rcbtn'; d[0].title = d[2]; d[0].setAttribute('aria-label', d[2]);
            d[0].innerHTML = '<i class="cp ' + d[1] + '" aria-hidden="true"></i><span class="rcbtn__t">' + d[2] + '</span>';
            seq.push(d[0]);
          });
        }
        seq.push(mail, edit);
        seq.forEach(function (a2) { if (a2) acts.appendChild(a2); });
        quita(acts.querySelector('.rperfil__contact'));
        acts.classList.add('rperfil__nav');
        if (box.firstChild) col.insertBefore(el('hr', 'rperfil__sep'), box.nextSibling);
        col.appendChild(acts);
      }

    }

    /* ===== PESTAÑA 1 · columna central ===== */
    if (main) {
      var idb = q1('.rperfil__id'), qq = q1('.rperfil__quote');
      var ctTxt = catsoc ? (catsoc.textContent || '').replace(/\s+/g, ' ').trim() : '';
      if (idb && !idb.querySelector('.rperfil__cat')) {
        /* «Clase S • Categoría social» a la derecha del alias; la clase la rellena rellenaClase() cuando se conoce el color del grupo */
        var ctEl = el('span', 'rperfil__cat'), ctC = el('span', 'rperfil__cat-c');
        ctEl.appendChild(ctC);
        if (ctTxt) { var ctB = el('b', '', ctTxt); ctB.setAttribute('data-catpop', slug(ctTxt)); ctEl.appendChild(ctB); }
        idb.appendChild(ctEl);
      }
      /* el alias muestra el nombre del personaje al pasar el ratón */
      var alH = idb && idb.querySelector('.rperfil__alias'), nomPj = idb ? (idb.getAttribute('data-nombre') || '').trim() : '';
      if (alH && nomPj && !alH.querySelector('.rperfil__alias-a') && alH.textContent.trim() !== nomPj) {
        var alT = alH.textContent.trim();
        alH.innerHTML = '';
        alH.appendChild(el('span', 'rperfil__alias-a', alT)); alH.appendChild(el('span', 'rperfil__alias-n', nomPj));
        alH.classList.add('tiene-nombre'); alH.setAttribute('tabindex', '0');
      }
      if (qq && idb && idb.nextSibling !== qq) idb.parentNode.insertBefore(qq, idb.nextSibling);
      var nk = q1('.rperfil__nicks');
      if (nk && !nk.getAttribute('data-bts-one')) {
        var txt = apodos && apodos.textContent.replace(/\s+/g, '').length && !/^(-+|—|–|n\/?a|ninguno|ninguna|sin apodos?|none)$/i.test(apodos.textContent.trim()) ? apodos.innerHTML
          : Array.prototype.map.call(nk.querySelectorAll('span'), function (x) { return x.textContent; }).join(', ');
        if (txt) { nk.innerHTML = ''; var one = document.createElement('span'); one.innerHTML = txt; nk.appendChild(one); nk.classList.remove('is-empty'); }
        else quita(nk);   /* sin apodos: no se muestra nada */
        nk.setAttribute('data-bts-one', '1');
      }
      var ub = q1('[data-slot="ubicacion"]'); if (ub) ub.classList.remove('rtile--wide');
      quita(q1('.rperfil__powers-wrap'));
    }

    /* ===== PESTAÑA 1 · columna derecha ===== */
    var nivel = q1('[data-slot="nivel"]'), rango = q1('[data-slot="clase"]') || q1('[data-slot="rango"]'), creditos = q1('[data-slot="creditos"]');
    rellenaClase(raiz);
    var credTxt = creditos ? (creditos.querySelector('.rtile__v') || creditos).textContent.trim() : '';

    var info = el('div', 'rperfil__info');
    var pTile = el('div', 'rstat rstat--power rstat--poder');
    var pv = el('span', 'rtile__v'), pl = el('span', 'rtile__l', 'Poder');
    if (poderes && poderes.textContent.replace(/\s+/g, '').length) pv.innerHTML = poderes.innerHTML;
    else { pv.textContent = '—'; pTile.classList.add('is-empty'); }
    pTile.appendChild(pv); pTile.appendChild(pl);
    var desc = el('div', 'rperfil__powerdesc');
    if (detalle && detalle.textContent.replace(/\s+/g, '').length) { desc.innerHTML = htmlUsuario(detalle); desc.classList.add('tiene'); }
    else { desc.textContent = 'Sin detalles del poder.'; desc.classList.add('vacio'); }
    quita(rango);   /* la clase va junto a la categoría social, a la derecha del alias */
    var seud = quita(q1('.rperfil__seud'));   /* el seudónimo va justo debajo de Rango */
    if (seud && !seud.classList.contains('is-empty')) info.appendChild(seud);
    if (rk) info.appendChild(rk);
    info.appendChild(barras(f));
    quita(creditos); quita(q1('.rperfil__stats'));
    /* Dólares y mensajes: pie del perfil con el aspecto de .rpost-stats */
    var pie = q1('.rperfil__foot');
    if (pie) {
      var mB = pie.querySelector('.rperfil__stat b'), nMs = mB ? mB.textContent.trim() : '';
      pie.classList.add('rpost-stats');
      pie.innerHTML = '';
      var oc = el('span', 'rperfil__stat'); oc.appendChild(el('b', '', nMs)); pie.appendChild(oc);   /* oculto por CSS; el logbook lo lee */
      [[credTxt, 'Dólares'], [nMs, 'Mensajes']].forEach(function (v) {
        if (!v[0] || v[0] === '—') return;
        var it = el('div', 'rpost-stat');
        it.appendChild(el('b', 'rpost-stat__v', v[0])); it.appendChild(el('span', 'rpost-stat__l', v[1]));
        pie.appendChild(it);
      });
    }
    var banner = q1('.rperfil__banner');
    if (side) {
      if (banner) side.insertBefore(info, banner.nextSibling); else side.appendChild(info);
    }
    /* poder y barras: bajo el avatar, encima de los botones */
    if (col) {
      var pb = el('div', 'rperfil__powerbox');
      quita(nivel);   /* el nivel de poder ya no es un dato: la clase (el grupo) lo sustituye */
      pTile.appendChild(desc); pTile.classList.add('con-desc');
      pb.appendChild(pTile);
      var avi = col.querySelector('.rperfil__avatarimg');
      col.insertBefore(pb, avi ? avi.nextSibling : col.firstChild);
    }
    /* Curiosidades: terminal bajo las barras (pestaña 1) */
    if (!curiosidades) {   /* respaldo: cualquier campo del perfil cuyo texto de etiqueta contenga "curiosid" */
      Array.prototype.forEach.call(raiz.querySelectorAll('.rpf'), function (r) {
        var lb = r.querySelector('.rpf-l'), ct = r.querySelector('.rpf-c');
        if (!curiosidades && lb && ct && slug(lb.textContent).indexOf('curiosid') > -1) curiosidades = ct;
      });
    }
    try { console.log('[BTS] perfil: Curiosidades →', curiosidades ? JSON.stringify(curiosidades.textContent.slice(0, 60)) : 'no encontrado'); } catch (e1) {}
    try {
      var w2 = el('section', 'rperfil__win rperfil__win--nohead'), term = el('div', 'rterm');
      var alias = (q1('.rperfil__alias') || {}).textContent || '';
      var cu = el('div', 'rterm__body');
      if (curiosidades && curiosidades.textContent.replace(/\s+/g, '').length) cu.innerHTML = htmlUsuario(curiosidades);
      else { cu.textContent = 'Sin registros. Archivo vacío.'; cu.classList.add('vacio'); }
      term.appendChild(cu);
      w2.appendChild(term);
      if (main) main.appendChild(w2);
    } catch (eT) { try { console.log('[BTS] perfil: error en Curiosidades', eT && eT.message); } catch (e2) {} }

    /* ===== PESTAÑA 2 · red de contactos y lore ===== */
    if (paneles[1]) {
      var w1 = ventanaPf('Relaciones'), rg = el('div', 'rrel');
      var n = 0;
      fichasDe(relaciones).forEach(function (d) {
        var it = el('div', 'rrel__it'), ph = el('div', 'rrel__ph'), imx = document.createElement('img');
        imx.src = d.img || 'https://placehold.co/100'; imx.alt = d.nombre || 'Vínculo';
        ph.appendChild(imx); it.appendChild(ph);
        it.appendChild(el('b', 'rrel__n', d.nombre || 'Sin nombre'));
        if (d.desc) it.appendChild(el('span', 'rrel__d', d.desc));
        if (d.link) { var aa = document.createElement('a'); aa.href = d.link; aa.className = 'rrel__a'; aa.appendChild(it); rg.appendChild(aa); }
        else rg.appendChild(it);
        n++;
      });
      for (; n < MIN_REL; n++) {
        var vi = el('div', 'rrel__it vacio'), vp = el('div', 'rrel__ph'), vimg = document.createElement('img');
        vimg.src = 'https://placehold.co/100'; vimg.alt = ''; vp.appendChild(vimg); vi.appendChild(vp);
        vi.appendChild(el('b', 'rrel__n', 'Sin vínculo')); rg.appendChild(vi);
      }
      w1.appendChild(carrusel(rg, '.rrel__it'));
      paneles[1].appendChild(w1);

      /* alianza (imagen + cuadro) a la izquierda y Cronología a la derecha, debajo de las relaciones */
      var w5 = ventanaPf('Alianza y cronología'), ag = el('div', 'ralian'), izq = el('div', 'ralian__l');
      var al = el('div', 'rperfil__ally'), im = aliado && aliado.querySelector('img');
      if (!im && aliado) { var uu = urlDe(aliado); if (uu) { im = document.createElement('img'); im.src = uu; im.alt = 'Aliado'; } }
      if (!im) { im = document.createElement('img'); im.src = 'https://placehold.co/250x150'; im.alt = 'Aliado'; al.classList.add('vacio'); }
      al.appendChild(im.cloneNode(true));
      izq.appendChild(al);
      var dd = el('div', 'ralian__d');
      var ti = quita(q1('[data-slot="alianza"]')); if (ti) dd.appendChild(ti);
      var ad = el('div', 'ralian__txt');
      if (aliadoDesc && aliadoDesc.textContent.replace(/\s+/g, '').length) ad.innerHTML = htmlUsuario(aliadoDesc);
      else { ad.textContent = 'Sin descripción.'; ad.classList.add('vacio'); }
      dd.appendChild(ad); izq.appendChild(dd);
      var der = el('div', 'ralian__r'), cr = el('div', 'rcrono');
      cr.appendChild(el('h3', 'rcrono__t', 'Cronología'));
      var cb = el('div', 'rcrono__b');
      if (cronologia && cronologia.textContent.replace(/\s+/g, '').length) cb.innerHTML = htmlUsuario(cronologia);
      else { cb.textContent = 'Sin cronología.'; cb.classList.add('vacio'); }
      cr.appendChild(cb); der.appendChild(cr);
      ag.appendChild(izq); ag.appendChild(der); w5.appendChild(ag);
      paneles[1].appendChild(w5);
    }

    /* ===== PESTAÑA 3 · multicuentas y logbook ===== */
    if (paneles[2]) {
      var w3 = ventanaPf('Multicuentas'), mg = el('div', 'rmulti'), m = 0;
      fichasDe(multis).forEach(function (d) {
        var tile = d.link ? document.createElement('a') : document.createElement('div');
        tile.className = 'rmulti__it';
        if (d.link) tile.href = d.link;
        var imm = document.createElement('img'); imm.src = d.img || 'https://placehold.co/250x150'; imm.alt = d.nombre || 'Multicuenta';
        tile.appendChild(imm);
        if (d.nombre) tile.appendChild(el('span', 'rmulti__n', d.nombre));
        mg.appendChild(tile); m++;
      });
      for (; m < MIN_MULTI; m++) {
        var vt = el('div', 'rmulti__it vacio'), vim = document.createElement('img');
        vim.src = 'https://placehold.co/250x150'; vim.alt = ''; vt.appendChild(vim); mg.appendChild(vt);
      }
      w3.appendChild(carrusel(mg, '.rmulti__it'));
      paneles[2].appendChild(w3);

      var w4 = ventanaPf('Logbook OOC'), lg = el('div', 'rlog');
      var tip = function (s) { var b = q1(s + ' .rdate__tip'); return b ? b.textContent.replace(/^[^·]*·\s*/, '').trim() : ''; };
      var cal = q1('.rdate--cal'), reg = tip('.rdate--cal') || (cal && (cal.getAttribute('data-fallback') || '').trim()) || '';
      var nac = tip('.rdate--cake');
      var lastB = q1('.rperfil__last b'), msgB = q1('.rperfil__stat b'), onl = q1('.rperfil__online');
      var filas = [
        ['Última visita', lastB ? lastB.textContent.trim() : ''],
        ['Estado', onl ? onl.innerHTML.trim() : '', true],
        ['Registro', reg],
        ['Cumpleaños', /sin fecha/i.test(nac) ? '' : nac]
      ];   /* Mensajes y Dólares ahora están en el pie del perfil */
      ooc.forEach(function (o) { filas.push([o.l, o.c.innerHTML.trim(), true]); });
      filas.forEach(function (r) {
        var row = el('div', 'rlog__row'), lb = el('span', 'rlog__l', r[0]), vv = el('span', 'rlog__v');
        if (r[1] && r[1] !== '—') { if (r[2]) vv.innerHTML = r[1]; else vv.textContent = r[1]; } else { vv.textContent = '—'; row.classList.add('is-empty'); }
        row.appendChild(lb); row.appendChild(vv); lg.appendChild(row);
      });
      w4.appendChild(lg);
      paneles[2].appendChild(w4);
    }
    paletaPerfil(raiz);
    /* hover por coordenadas: funciona aunque algo transparente tape las imágenes */
    if (!raiz.getAttribute('data-bts-hv')) {
      raiz.setAttribute('data-bts-hv', '1');
      var marca = function (x, y) {
        Array.prototype.forEach.call(raiz.querySelectorAll('.rrel__it, .rmulti__it'), function (t) {
          var r = t.getBoundingClientRect();
          t.classList.toggle('is-hover', x != null && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
        });
      };
      document.addEventListener('mousemove', function (e) { if (raiz.querySelector('.rperfil__panel:not([hidden]) .rrel, .rperfil__panel:not([hidden]) .rmulti')) marca(e.clientX, e.clientY); }, { passive: true });
      document.addEventListener('mouseleave', function () { marca(null, null); });
    }
    /* los botones de nacimiento e inscripción ya no se muestran: sus datos están en el Logbook */
    Array.prototype.forEach.call(raiz.querySelectorAll('.rdate'), quita);
  }

  /* ---- Índice v3: tarjeta de foro (título + cifras, descripción, enlaces, imagen,
     último tema, último autor con avatar circular) -------------------------------
     Reconstruye cada fila de .forabg ul.topiclist.forums (índice y caja de
     subforos) con las piezas que ya trae: título, FORUM_DESC (.rfordesc,
     .rforlinks, .rforimg o texto plano), cifras y último mensaje. Lo original se
     conserva oculto. Para volver a la estructura anterior: INDICE_V3 = false. */
  var INDICE_V3 = true;

  function indiceV3() {
    if (!INDICE_V3) return;
    var filas = document.querySelectorAll('.forabg ul.topiclist.forums > li.row');
    for (var i = 0; i < filas.length; i++) {
      var li = filas[i];
      if (li.getAttribute('data-bts-c3')) continue;
      li.setAttribute('data-bts-c3', '1');
      var h = li.querySelector('.hierarchy'), dl = li.querySelector('dl.icon');
      if (!h || !dl) continue;
      var tit = h.querySelector('a.forumtitle') || h.querySelector('a');
      var dt = dl.querySelector('dd.topics'), dp = dl.querySelector('dd.posts'), dlp = dl.querySelector('dd.lastpost');
      var num = function (n) { var m = n ? n.textContent.match(/\d[\d.,]*/) : null; return m ? m[0] : '0'; };

      /* descripción: .rsingleforum / .rdoubleforum o cualquier contenido entre el título y las cifras */
      var cont = li.querySelector('.rsingleforum, .rdoubleforum');
      var desc = null, links = null, img = null;
      if (cont) {
        desc = cont.querySelector('.rfordesc'); links = cont.querySelector('.rforlinks'); img = cont.querySelector('.rforimg');
      } else {
        desc = document.createElement('div');
        for (var n = h.nextSibling; n && n !== dl; n = n.nextSibling) desc.appendChild(n.cloneNode(true));
      }

      var card = el('div', 'rc3');
      /* cabecera */
      var head = el('div', 'rc3__head');
      var t = el('a', 'rc3__title'); t.href = tit ? tit.getAttribute('href') : '#'; t.innerHTML = tit ? tit.innerHTML : h.textContent;
      head.appendChild(t); head.appendChild(el('span', 'rc3__line'));
      head.appendChild(el('span', 'rc3__badge', num(dt) + ' temas'));
      head.appendChild(el('span', 'rc3__badge', num(dp) + ' msgs'));
      card.appendChild(head);
      /* texto */
      var cd = el('div', 'rc3__desc');
      if (desc && desc.textContent.replace(/\s+/g, '').length) cd.innerHTML = desc.innerHTML; else cd.classList.add('vacio');
      card.appendChild(cd);
      /* enlaces (chips) */
      if (links && links.querySelector('a')) {
        var ch = el('div', 'rc3__chips'); ch.innerHTML = links.innerHTML; card.appendChild(ch);
      }
      /* columna derecha: imagen, avatar, último tema y último autor */
      var side = el('div', 'rc3__side');
      var bg = img ? (img.style.backgroundImage || '') : '';
      if (bg) {
        var im = el('div', 'rc3__img'); im.style.backgroundImage = bg; side.appendChild(im);
        li.style.setProperty('--rc3-img', bg);
      }
      var av = dlp ? dlp.querySelector('.lastpost-avatar img') : null;
      var topic = dlp ? dlp.querySelector('a[href*="/t"], a[title]') : null;
      var user = null;
      if (dlp) { var as = dlp.querySelectorAll('a'); for (var k = 0; k < as.length; k++) if (/\/u\d+/.test(as[k].getAttribute('href') || '') && as[k].textContent.trim()) { user = as[k]; break; } }
      var ultimo = null;
      if (dlp) { var as2 = dlp.querySelectorAll('a'); for (var q = 0; q < as2.length; q++) if (/#\d+|[?&]p=|\/p\d+/.test(as2[q].getAttribute('href') || '') && as2[q] !== user && !as2[q].textContent.trim()) { ultimo = as2[q]; break; } }
      if (topic || user) {
        if (av) { var aw = el('a', 'rc3__av'); aw.href = user ? user.getAttribute('href') : '#'; var ai = document.createElement('img'); ai.src = av.getAttribute('src'); ai.alt = user ? user.textContent : ''; ai.loading = 'lazy'; aw.appendChild(ai); side.appendChild(aw); }
        else side.classList.add('sin-av');
        if (topic) {
          var b1 = el('a', 'rc3__btn'); b1.href = topic.getAttribute('href'); b1.title = topic.getAttribute('title') || topic.textContent; b1.textContent = topic.textContent.trim(); side.appendChild(b1);
        }
        if (user) {
          var b2 = el('a', 'rc3__btn rc3__btn--user'); b2.href = (ultimo || user).getAttribute('href');
          b2.title = user.textContent.trim() + ' · ' + (dlp.textContent.match(/\d{1,2}[:h]\d{2}[^\n]*$/) || [''])[0];
          b2.appendChild(el('span', 'rc3__uname', user.textContent.trim())); b2.appendChild(el('span', 'rc3__arrow', '→'));
          var cg = dlp.querySelector('.color-groups'); var col = window.getComputedStyle(cg || user).color; if (col) { b2.style.setProperty('--user-color', col); li.style.setProperty('--user-color', col); }
          side.appendChild(b2);
        }
      } else {
        side.appendChild(el('span', 'rc3__btn rc3__btn--none', 'Sin mensajes'));
      }
      card.appendChild(side);
      li.classList.add('rc3-row');
      li.appendChild(card);
    }
  }

  /* Banner hacia arriba: la imagen ocupa también el hueco libre sobre el banner
     (hasta el borde superior de la página). Mide ese hueco y lo guarda en
     --burnthesky-banner-up; el CSS estira el banner esa cantidad hacia arriba. */
  function bannerArriba() {
    var h = document.querySelector('#headercontainer #header');
    if (!h) return;
    var root = document.documentElement;
    var up = parseFloat(root.style.getPropertyValue('--burnthesky-banner-up')) || 0;
    var top = Math.max(0, Math.round(h.getBoundingClientRect().top + (window.pageYOffset || 0) + up));
    if (top !== up) root.style.setProperty('--burnthesky-banner-up', top + 'px');
  }
  window.addEventListener('resize', function () { try { bannerArriba(); } catch (e) {} });


  /* ---- Expediente (.burnts-sheet): limpieza del HTML que deja el editor de Foroactivo ----------
     El editor mete <br> y texto "&nbsp; &nbsp;" entre las etiquetas (por la sangría del código). Dentro
     de las columnas flex cada uno de esos textos se convierte en un elemento más y suma separación. Aquí
     se quitan los <br> y los textos en blanco/nbsp que cuelgan directamente de un contenedor y, en los
     párrafos, la sangría del principio y del final. El texto real no se toca. */
  function limpiaFichas() {
    var hojas = document.querySelectorAll('.burnts-sheet, .btab, .btab-aviso');
    Array.prototype.forEach.call(hojas, function (h) {
      if (h.getAttribute('data-bts-limpia')) return;
      h.setAttribute('data-bts-limpia', '1');
      var vacio = /^[\s\u00a0]*$/;
      var todos = [h].concat(Array.prototype.slice.call(h.querySelectorAll('*')));
      todos.forEach(function (n) {
        var esP = n.tagName === 'P';
        var hijos = Array.prototype.slice.call(n.childNodes);
        hijos.forEach(function (c) {
          if (c.nodeType === 3 && vacio.test(c.nodeValue) && !esP) n.removeChild(c);
          else if (c.nodeType === 1 && c.tagName === 'BR' && !esP) n.removeChild(c);
        });
        if (esP) {
          var primero = n.firstChild, ultimo = n.lastChild;
          while (primero && ((primero.nodeType === 3 && vacio.test(primero.nodeValue)) || (primero.nodeType === 1 && primero.tagName === 'BR'))) { n.removeChild(primero); primero = n.firstChild; }
          while (ultimo && ((ultimo.nodeType === 3 && vacio.test(ultimo.nodeValue)) || (ultimo.nodeType === 1 && ultimo.tagName === 'BR'))) { n.removeChild(ultimo); ultimo = n.lastChild; }
          if (n.firstChild && n.firstChild.nodeType === 3) n.firstChild.nodeValue = n.firstChild.nodeValue.replace(/^[\s\u00a0]+/, '');
          if (n.lastChild && n.lastChild.nodeType === 3) n.lastChild.nodeValue = n.lastChild.nodeValue.replace(/[\s\u00a0]+$/, '');
        }
      });
    });
  }

  /* Paginación de los temas: quita los puntos "•" sueltos que separaban Compartir y ¡Más! */
  // Botones de categoría de tiendas/medalleros: el botón n lleva a la sección n (.btab__seccion) de su tablilla
  function navCategorias() {
    Array.prototype.forEach.call(document.querySelectorAll('.btab__cats'), function (nav) {
      if (nav.getAttribute('data-bts-cats')) return; nav.setAttribute('data-bts-cats', '1');
      var tab = nav.parentNode;
      while (tab && !(tab.className && /(^|\s)btab(\s|$)/.test(tab.className))) tab = tab.parentNode;
      if (!tab) return;
      var botones = nav.querySelectorAll('.btab__cat'), secs = tab.querySelectorAll('.btab__seccion');
      Array.prototype.forEach.call(botones, function (b, i) {
        b.onclick = function (e) {
          var s = secs[i]; if (!s) return true;
          if (e && e.preventDefault) e.preventDefault();
          try { s.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) { s.scrollIntoView(); }
          return false;
        };
      });
    });
  }

  /* Tablillas con pestañas (.btab--pestanas): cada botón (.btab__tab) muestra su panel (.btab__panel) y oculta los demás; el botón n abre el panel n.
     El clic se atiende con UN solo oyente en el documento (no con onclick en cada botón): así sigue funcionando aunque otro script (p. ej. [limpio]) vuelva a escribir el HTML del mensaje. */
  function pestanasIr(tab, n) {
    var botones = tab.querySelectorAll('.btab__tab'), paneles = tab.querySelectorAll('.btab__panel');
    if (!botones.length || !paneles.length) return;
    Array.prototype.forEach.call(botones, function (b, i) { b.classList.toggle('is-on', i === n); b.setAttribute('aria-selected', i === n ? 'true' : 'false'); });
    Array.prototype.forEach.call(paneles, function (p, i) { p.classList.toggle('is-on', i === n); });
    tab.classList.add('btab--js');
  }
  function pestanasBtab() {
    if (!window.__btsPestanasClic) {
      window.__btsPestanasClic = true;
      document.addEventListener('click', function (e) {
        var t = e.target;
        while (t && t !== document && !(t.classList && t.classList.contains('btab__tab'))) t = t.parentNode;
        if (!t || t === document) return;
        var tab = t.parentNode;
        while (tab && tab !== document && !(tab.classList && tab.classList.contains('btab--pestanas'))) tab = tab.parentNode;
        if (!tab || tab === document) return;
        e.preventDefault();
        pestanasIr(tab, Array.prototype.indexOf.call(tab.querySelectorAll('.btab__tab'), t));
      }, false);
    }
    Array.prototype.forEach.call(document.querySelectorAll('.btab--pestanas'), function (tab) {
      if (!tab.querySelector('.btab__tab.is-on')) pestanasIr(tab, 0);
      else tab.classList.add('btab--js');
    });
  }
  /* Tablilla de guía con pestañas (.bguia--pestanas): el botón n (.bguia__tab sin enlace real) abre el panel n (.bguia__panel).
     Un botón con href real (no "#") se deja actuar como enlace normal y no cuenta para el orden de los paneles. Mismo oyente único en el documento que arriba. */
  function bguiaEsEnlace(b) { var h = (b.getAttribute('href') || '').replace(/\s/g, ''); return !!h && h.charAt(0) !== '#' && !/^javascript:/i.test(h); }
  function bguiaBotones(t) { return Array.prototype.filter.call(t.querySelectorAll('.bguia__tab'), function (b) { return !bguiaEsEnlace(b); }); }
  function pestanasBguiaIr(tab, n) {
    var botones = bguiaBotones(tab), paneles = tab.querySelectorAll('.bguia__panel');
    if (!botones.length || !paneles.length) return;
    botones.forEach(function (b, i) { b.classList.toggle('is-on', i === n); b.setAttribute('aria-selected', i === n ? 'true' : 'false'); });
    Array.prototype.forEach.call(paneles, function (p, i) { p.classList.toggle('is-on', i === n); });
    tab.classList.add('bguia--js');
  }
  function pestanasBguia() {
    if (!window.__btsBguiaClic) {
      window.__btsBguiaClic = true;
      document.addEventListener('click', function (e) {
        var t = e.target;
        while (t && t !== document && !(t.classList && t.classList.contains('bguia__tab'))) t = t.parentNode;
        if (!t || t === document || bguiaEsEnlace(t)) return;
        var tab = t.parentNode;
        while (tab && tab !== document && !(tab.classList && tab.classList.contains('bguia--pestanas'))) tab = tab.parentNode;
        if (!tab || tab === document) return;
        e.preventDefault();
        pestanasBguiaIr(tab, bguiaBotones(tab).indexOf(t));
      }, false);
    }
    Array.prototype.forEach.call(document.querySelectorAll('.bguia--pestanas'), function (tab) {
      if (!tab.querySelector('.bguia__tab.is-on')) pestanasBguiaIr(tab, 0);
      else tab.classList.add('bguia--js');
    });
  }
  /* Barra "Estás aquí": convierte el elemento nativo .pathname-box (enlaces a.nav) en una barra fija abajo a la derecha.
     En el índice no se muestra; de las repeticiones (arriba y abajo de la página) solo queda una. Los separadores » nativos se sustituyen por ›. */
  function migasFlotantes() {
    var cajas = document.querySelectorAll('.pathname-box'), ruta = location.pathname.replace(/\/+$/, '');
    if (!cajas.length) return;
    var enIndice = ruta === '' || /^\/(forum|index|index\.forum)$/i.test(ruta);
    var primera = null;
    Array.prototype.forEach.call(cajas, function (c) {
      if (enIndice || !c.querySelector('a.nav') || primera) { c.classList.remove('bts-migas'); if (primera || enIndice) c.classList.add('bts-oculto'); return; }
      primera = c; c.classList.add('bts-migas'); c.classList.remove('bts-oculto');
      Array.prototype.forEach.call(c.querySelectorAll('p'), function (p) {
        Array.prototype.slice.call(p.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var t = n.nodeValue.replace(/\s+/g, ' ');
            if (/^[\s»›>\-–—·|/]+$/.test(t) && /[»›>\-–—·|/]/.test(t)) { var s = document.createElement('span'); s.className = 'bts-migas__sep'; s.textContent = '›'; p.replaceChild(s, n); }
            else if (!/\S/.test(t)) p.removeChild(n);
            else n.nodeValue = t.replace(/\s*[»›>]\s*/g, ' ');
          }
        });
      });
    });
  }
  function limpiaPaginacion() {
    Array.prototype.forEach.call(document.querySelectorAll('.topic-actions .pagination'), function (p) {
      Array.prototype.slice.call(p.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && /^[\s\u00a0]*[•·][\s\u00a0]*$/.test(n.nodeValue)) p.removeChild(n);
      });
      var t = p.lastChild;
      if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/[\s\u00a0]*[•·][\s\u00a0]*$/, '');
    });
  }

  /* Cajas [code]: barra "CÓDIGO: / COPIAR CÓDIGO" y, si justo antes hay un título en negrita
     ([b]Físico[/b]), ese título pasa a estilo de encabezado. */
  function cajasCodigo() {
    Array.prototype.forEach.call(document.querySelectorAll('.postbody .codebox'), function (cb) {
      if (cb.getAttribute('data-bts-code')) return;
      cb.setAttribute('data-bts-code', '1');
      var fuente = cb.querySelector('code') || cb.querySelector('pre') || cb.querySelector('dd');
      if (!fuente) return;
      var etiqueta = cb.querySelector(':scope > dt, :scope > p, :scope > .codebox-title');
      if (etiqueta) etiqueta.classList.add('rcode__orig');
      var head = document.createElement('div'); head.className = 'rcode__head';
      var lb = document.createElement('span'); lb.textContent = 'Código:';
      var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'rcode__btn'; bt.textContent = 'Copiar código';
      bt.addEventListener('click', function () {
        var txt = (fuente.innerText || fuente.textContent || '').replace(/\u00a0/g, ' ');
        var ok = function () { bt.textContent = '¡Copiado!'; setTimeout(function () { bt.textContent = 'Copiar código'; }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { copiaViejo(txt); ok(); });
        else { copiaViejo(txt); ok(); }
      });
      head.appendChild(lb); head.appendChild(bt);
      cb.insertBefore(head, cb.firstChild);
      cb.classList.add('rcode');
      var ant = cb.previousSibling;
      while (ant && ((ant.nodeType === 3 && !ant.nodeValue.trim()) || (ant.nodeType === 1 && ant.tagName === 'BR'))) ant = ant.previousSibling;
      if (ant && ant.nodeType === 1 && /^(B|STRONG)$/.test(ant.tagName)) ant.classList.add('rcode__titulo');
    });
  }
  function copiaViejo(t) {
    var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
    document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a);
  }

  /* ==========================================================================
     SUBFOROS Y CATEGORÍAS (viewforum)
     · Quita "Ordenar por" y "Cambiar a" y la leyenda de iconos.
     · Pone un icono propio a cada tema según su estado (nuevo / leído,
       popular, cerrado, anuncio, nota, anuncio global).
     · Estiliza la ruta "Burn The Sky :: Categoría :: Foro" cambiando los "::".
     Todo se detecta por TEXTO (no por clases), así que sirve aunque la
     plantilla cambie. En la consola (F12) sale "[BTS] foro: ..." con lo que
     encontró.
     ========================================================================== */
  var SVG_TEMA = {
    chat:  '<path d="M4 5h16v11H9l-5 4z"/>',
    hot:   '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
    lock:  '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    anuncio: '<path d="M4 10v4h3l8 4V6L7 10z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
    nota:  '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/>',
    global: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'
  };
  function foroVista() {
    try { foroVistaInt(); } catch (e) { try { console.log('[BTS] foro ERROR:', e && e.message, e && e.stack); } catch (e2) {} }
  }
  function foroVistaInt() {
    var raiz = document.getElementById('page-body') || document.body;
    var lista = document.querySelector('ul.topiclist.topics, ul.topiclist');
    if (!lista || raiz.getAttribute('data-bts-foro')) return;
    raiz.setAttribute('data-bts-foro', '1');
    var info = { orden: 0, leyenda: 0, ruta: 0, iconos: 0 };

    /* 1. Ordenar por / Cambiar a */
    Array.prototype.forEach.call(document.querySelectorAll('select'), function (s) {
      if (s.closest('#page-header, .rpostcontainer, #quick_reply, #quick-reply')) return;
      var t = (s.textContent || '').toLowerCase();
      if (/seleccionar un foro|fecha de creaci|t[ií]tulo del tema/.test(t)) {
        var caja = s.closest('form') || s.closest('fieldset') || s.parentNode;
        if (caja && !caja.querySelector('ul.topiclist')) { caja.classList.add('bts-oculto'); info.orden++; }
      }
    });
    var tw = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null, false), nodo, borrar = [];
    while ((nodo = tw.nextNode())) {
      if (/^\s*(ordenar por|cambiar a)\s*:?\s*$/i.test(nodo.nodeValue)) borrar.push(nodo.parentNode);
    }
    borrar.forEach(function (p) {
      if (p && p !== raiz && !p.querySelector('ul.topiclist') && /^\s*(ordenar por|cambiar a)\s*:?\s*$/i.test(p.textContent)) p.classList.add('bts-oculto');
    });

    /* 2. Leyenda: se busca el bloque que contiene "Anuncio global" y no la lista de temas */
    tw = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null, false);
    var ley = null;
    while ((nodo = tw.nextNode())) {
      if (/^\s*anuncio global\s*$/i.test(nodo.nodeValue)) { ley = nodo.parentNode; break; }
    }
    if (ley) {
      var mejor = ley;
      while (mejor.parentNode && mejor.parentNode !== raiz && mejor.parentNode !== document.body) {
        var p = mejor.parentNode, txt = (p.textContent || '');
        if (p.querySelector('ul.topiclist') || /usuarios navegando|ordenar por/i.test(txt)) break;
        mejor = p;
      }
      mejor.classList.add('bts-oculto'); info.leyenda++;
      var prev = mejor.previousElementSibling;
      if (prev && /^\s*leyenda\s*$/i.test(prev.textContent || '')) prev.classList.add('bts-oculto');
    }
    Array.prototype.forEach.call(raiz.querySelectorAll('*'), function (e) {
      if (!e.children.length && /^\s*leyenda\s*$/i.test(e.textContent || '') && !e.closest('ul.topiclist')) {
        var c = e.closest('div, p, li, h3, h4') || e; if (!c.querySelector('ul.topiclist')) c.classList.add('bts-oculto');
      }
    });

    /* 3. Ruta: "::" -> flecha y estilo de migas */
    var origen = location.origin + '/', cab = document.getElementById('page-header');
    var raizLink = null, as = raiz.querySelectorAll('a');
    for (var i = 0; i < as.length; i++) {
      var h = as[i].getAttribute('href') || '';
      if ((h === '/' || h === origen || h === origen.slice(0, -1)) && !(cab && cab.contains(as[i])) && /::/.test((as[i].parentNode.textContent || ''))) { raizLink = as[i]; break; }
    }
    if (raizLink) {
      var cont = raizLink.parentNode;
      cont.classList.add('bts-crumbs'); info.ruta++;
      var tw2 = document.createTreeWalker(cont, NodeFilter.SHOW_TEXT, null, false), ns = [];
      while ((nodo = tw2.nextNode())) { if (/::/.test(nodo.nodeValue)) ns.push(nodo); }
      ns.forEach(function (n) {
        var partes = n.nodeValue.split('::'), frag = document.createDocumentFragment();
        partes.forEach(function (tx, k) {
          if (tx.trim()) frag.appendChild(document.createTextNode(tx));
          if (k < partes.length - 1) { var sp = document.createElement('span'); sp.className = 'bts-sep'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = '›'; frag.appendChild(sp); }
        });
        n.parentNode.replaceChild(frag, n);
      });
    }

    /* 4. Cada tema pasa a ser una tarjeta: icono + título + contadores + imagen del último mensaje */
    var usuarios = {};
    info.filas = 0; info.errores = [];
    Array.prototype.forEach.call(document.querySelectorAll('ul.topiclist.topics li.row'), function (li) {
      info.filas++;
      try {
      if (li.classList.contains('rtema-li')) return;
      var dl = li.querySelector('dl'); if (!dl) return;
      /* el título puede ir en un dt o en un dd.dterm, según la plantilla */
      var dt = li.querySelector('dt') || li.querySelector('dd.dterm') || (li.querySelector('a.topictitle') || {}).parentNode;
      if (!dt) return;
      var tEl = dt.getAttribute('title') ? dt : (dl.querySelector('[title]') || dl), tit = tEl.getAttribute('title') || '';
      var bg = ((dl.getAttribute('style') || '') + ' ' + (dl.className || '')).toLowerCase(),
          s = (tit + ' ' + bg).toLowerCase(), tipo = 'chat';
      if (/anuncio global|global_announce|global/.test(s)) tipo = 'global';
      else if (/anuncio|announce/.test(s)) tipo = 'anuncio';
      else if (/\bnota\b|sticky/.test(s)) tipo = 'nota';
      else if (/cerrado|locked/.test(s)) tipo = 'lock';
      else if (/popular|_hot|hot_/.test(s)) tipo = 'hot';
      var leido = /no hay nuevos/.test(s) || (/(^|[_\/-])read/.test(bg) && !/unread/.test(bg)),
          nuevo = !leido && /nuevos|unread|_new|new_/.test(s) ? 1 : 0;

      var titulo = dt.querySelector('a.topictitle') || dt.querySelector('a'),
          lp = li.querySelector('dd.lastpost'),
          nPos = li.querySelector('dd.posts'), nVis = li.querySelector('dd.views');
      function num(d) { var m = d ? (d.firstChild && d.firstChild.nodeValue || d.textContent || '').match(/[\d.,]+/) : null; return m ? m[0] : '0'; }
      /* autor del tema: el primer enlace a un perfil dentro del dt que no sea el título */
      var autor = null, aa = dt.querySelectorAll('a');
      for (var k = 0; k < aa.length; k++) { if (aa[k] !== titulo && /\/u\d+/.test(aa[k].getAttribute('href') || '')) { autor = aa[k]; break; } }
      /* último mensaje: usuario, fecha y enlace al mensaje */
      var uLink = null, pLink = null, avatar = '', fecha = '';
      if (lp) {
        var la = lp.querySelectorAll('a');
        for (var j = 0; j < la.length; j++) {
          var h = la[j].getAttribute('href') || '';
          if (!uLink && /\/u\d+/.test(h) && !la[j].querySelector('img')) uLink = la[j];
          else if (!pLink && /#|\/t\d+/.test(h)) pLink = la[j];
        }
        var av = lp.querySelector('.lastpost-avatar img, img[src*="avatar"], img');
        if (av && !/empty\.gif|placehold/.test(av.getAttribute('src') || '') && !/topic_|icon_/.test(av.getAttribute('src') || '')) avatar = av.getAttribute('src');
        var tmp = lp.cloneNode(true);
        Array.prototype.forEach.call(tmp.querySelectorAll('dfn, a, img'), function (x) { x.parentNode.removeChild(x); });
        fecha = (tmp.textContent || '').replace(/últimos mensajes/i, '').replace(/\s+/g, ' ').replace(/^\s*(por|by)\s+/i, '').trim();
      }
      var uid = uLink && (uLink.getAttribute('href').match(/\/u(\d+)/) || [])[1];

      var card = document.createElement('div'); card.className = 'rtema';
      var main = document.createElement('div'); main.className = 'rtema__main';
      var ic = document.createElement('span');
      ic.className = 'rtico'; ic.setAttribute('data-tipo', tipo); ic.setAttribute('data-nuevo', nuevo);
      ic.title = tit || (nuevo ? 'Nuevos mensajes' : 'No hay nuevos mensajes');
      ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + SVG_TEMA[tipo] + '</svg>';
      main.appendChild(ic);
      var txt = document.createElement('div'); txt.className = 'rtema__txt';
      var top = document.createElement('div'); top.className = 'rtema__top';
      var tt = document.createElement('div'); tt.className = 'rtema__title';
      if (titulo) { var t2 = titulo.cloneNode(true); tt.appendChild(t2); }
      top.appendChild(tt);
      var pills = document.createElement('div'); pills.className = 'rtema__pills';
      pills.innerHTML = '<span><b>' + num(nPos) + '</b> resp.</span><span><b>' + num(nVis) + '</b> vistos</span>';
      top.appendChild(pills); txt.appendChild(top);
      var by = document.createElement('div'); by.className = 'rtema__by';
      var quien = document.createElement('span'); quien.className = 'rtema__who';
      quien.appendChild(document.createTextNode('por '));
      if (autor) quien.appendChild(autor.cloneNode(true)); else { var sa = document.createElement('b'); sa.textContent = (dt.textContent.match(/por\s+(.+?)\s*$/i) || [, ''])[1]; quien.appendChild(sa); }
      by.appendChild(quien);
      var pag = dt.querySelector('.pagination, .gotopage, p.pagination');
      if (pag) { var pg = pag.cloneNode(true); pg.classList.add('rtema__pag'); by.appendChild(pg); }
      txt.appendChild(by); main.appendChild(txt); card.appendChild(main);

      var last = document.createElement('a'); last.className = 'rtema__last';
      last.href = (pLink && pLink.getAttribute('href')) || (titulo && titulo.getAttribute('href')) || '#';
      var im = document.createElement('i'); im.className = 'rtema__img'; if (avatar) im.style.backgroundImage = 'url("' + avatar + '")';
      else im.classList.add('sin');
      last.appendChild(im);
      var f = document.createElement('span'); f.className = 'rtema__date'; f.textContent = fecha; last.appendChild(f);
      var u = document.createElement('span'); u.className = 'rtema__user';
      u.textContent = uLink ? 'por ' + (uLink.textContent || '').trim() + ' →' : ''; last.appendChild(u);
      card.appendChild(last);

      li.appendChild(card); li.classList.add('rtema-li'); info.iconos++;
      if (uid) { var uu = usuarios[uid] = usuarios[uid] || { ims: [], href: '' }; uu.ims.push(im); if (!uu.href) uu.href = (pLink && pLink.getAttribute('href')) || (titulo && titulo.getAttribute('href')) || ''; }
      } catch (err) { info.errores.push(String(err && err.message || err)); try { var bad = li.querySelector('.rtema'); if (bad) bad.parentNode.removeChild(bad); li.classList.remove('rtema-li'); } catch (e2) {} }
    });

    /* 4b. Imagen del último mensaje: campo "Imagen post" del usuario o, si no lo tiene, su avatar.
       Se lee del propio mensaje (la página del tema, donde ya salen sus campos de perfil) y se guarda
       12 horas en el navegador (10 minutos si no se encontró nada). */
    function ponImagen(ims, url) {
      if (!url) return;
      ims.forEach(function (x) { x.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")'; x.classList.remove('sin'); });
    }
    Object.keys(usuarios).forEach(function (uid) {
      var clave = 'bts-ip2-' + uid, ims = usuarios[uid].ims, href = usuarios[uid].href, c = null;
      try { c = JSON.parse(localStorage.getItem(clave) || 'null'); } catch (e) {}
      if (c && Date.now() - c.t < (c.u ? 43200000 : 600000)) { ponImagen(ims, c.u); return; }
      if (!window.fetch || !href) return;
      fetch(href, { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
        var d = new DOMParser().parseFromString(html, 'text/html'), url = '', av2 = '', etiquetas = [], elegido = null;
        var hm = href.match(/#(p\d+)/), reUid = new RegExp('/u' + uid + '(?!\\d)');
        if (hm) elegido = d.getElementById(hm[1]);
        if (!elegido || !elegido.querySelector('.postprofile')) {
          var posts = d.querySelectorAll('.post');
          for (var q = posts.length - 1; q >= 0; q--) {
            var as2 = posts[q].querySelectorAll('a');
            for (var w = 0; w < as2.length; w++) { if (reUid.test(as2[w].getAttribute('href') || '')) { elegido = posts[q]; break; } }
            if (elegido && elegido.querySelector('.postprofile') && posts[q] === elegido) break;
          }
        }
        if (elegido) {
          Array.prototype.forEach.call(elegido.querySelectorAll('.postprofile .postprofile-field'), function (f) {
            var nm = nombre(f); etiquetas.push(nm);
            if (slug(nm).replace(/-/g, '') !== 'imagenpost') return;
            var v = f.querySelector('.postprofile-field-content') || f, i = v.querySelector('img'), m = (v.textContent || '').match(/https?:\/\/\S+/);
            url = i ? (i.getAttribute('src') || '') : (m ? m[0] : '');
          });
          var ia = elegido.querySelector('.postprofile .ravatar img');
          if (ia) av2 = ia.getAttribute('src') || '';
        }
        if (/empty\.gif|placehold/.test(url)) url = '';
        if (/empty\.gif|placehold|blank/.test(av2)) av2 = '';
        var final = url || av2;
        try { console.log('[BTS] imagen del usuario ' + uid + ':', url ? 'campo Imagen post' : (av2 ? 'avatar (no hay Imagen post)' : 'ninguna'), '| mensaje encontrado:', !!elegido, '| campos:', etiquetas.join(', ')); } catch (e) {}
        try { localStorage.setItem(clave, JSON.stringify({ t: Date.now(), u: final })); } catch (e) {}
        ponImagen(ims, final);
      }).catch(function (er) { try { console.log('[BTS] imagen: no se pudo leer ' + href, er); } catch (e) {} });
    });

    /* 5. Fuera "Usuarios navegando en este foro" y el buscador suelto; el título del foro se marca para darle estilo */
    var tw3 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false), n3;
    while ((n3 = tw3.nextNode())) {
      if (/usuarios navegando en este foro/i.test(n3.nodeValue) && !(cab && cab.contains(n3))) {
        var e3 = n3.parentNode;
        while (e3.parentNode && e3.parentNode !== raiz && e3.parentNode !== document.body &&
               (e3.parentNode.textContent || '').replace(/\s+/g, '') === (e3.textContent || '').replace(/\s+/g, '')) e3 = e3.parentNode;
        if (!e3.querySelector('ul.topiclist')) e3.classList.add('bts-oculto');
        break;
      }
    }
    Array.prototype.forEach.call(document.querySelectorAll('#keywords, input[name="search_keywords"]'), function (kw) {
      if (cab && cab.contains(kw)) return;
      var sb = kw.closest('#search-box, form') || kw.parentNode; if (sb && !sb.querySelector('ul.topiclist')) sb.classList.add('bts-oculto');
    });
    /* el botón de nuevo tema ocupa el lugar del buscador; "Marcar todos... / ¡Más!" se trae a la misma fila */
    var ta = document.querySelector('.topic-actions');
    if (ta && ta.querySelector('.bts-crumbs') && !(cab && cab.contains(ta))) {
      var mk = null;
      Array.prototype.forEach.call(document.querySelectorAll('a'), function (x) {
        if (!mk && /marcar todos los temas/i.test(x.textContent || '') && !(cab && cab.contains(x)) && !ta.contains(x) && (x.compareDocumentPosition(lista) & 4)) mk = x;
      });
      if (mk) {
        var cont = mk;
        while (cont.parentNode && !cont.parentNode.contains(ta) && !cont.parentNode.querySelector('ul.topiclist') && (cont.parentNode.textContent || '').trim().length < 90) cont = cont.parentNode;
        if (!cont.contains(ta) && !cont.querySelector('ul.topiclist')) { cont.classList.add('bts-nav-marcar'); ta.appendChild(cont); info.marcar = 1; }
      }
    }
    var ult = document.querySelector('.bts-crumbs a:last-of-type');
    if (ult) {
      var hs = document.querySelectorAll('h1, h2');
      for (var q = 0; q < hs.length; q++) {
        if ((hs[q].textContent || '').trim().toLowerCase() === (ult.textContent || '').trim().toLowerCase() && !(cab && cab.contains(hs[q]))) { hs[q].classList.add('bts-foro-titulo'); break; }
      }
    }
    document.body.setAttribute('data-bts-foro', '1');
    try { console.log('[BTS] foro:', info); } catch (e) {}
  }

  var avisado = false;

  function arrancar() {
    try { limpiaFichas(); cajasCodigo(); navCategorias(); pestanasBtab(); pestanasBguia(); migasFlotantes(); limpiaPaginacion(); iconosPost(); botonesTema(); perfil(); premiosPerfil(); indiceV3(); bannerArriba(); foroVista(); } catch (e) {}
    var posts = document.querySelectorAll('.post');
    for (var n = 0; n < posts.length; n++) {
      var post = posts[n];
      if (post.getAttribute('data-bts-post')) continue;
      var campos = post.querySelectorAll('.postprofile .postprofile-field');
      var iconBox = post.querySelector('.rtopicicon'), frBox = post.querySelector('.rphrase'),
          poBox = post.querySelector('.rpower'), invBox = post.querySelector('.rpost-inv');
      if (!iconBox && !frBox && !poBox && !invBox) continue;   // mensaje oculto u otra plantilla
      post.setAttribute('data-bts-post', '1');

      var nombres = [], f = {};
      for (var i = 0; i < campos.length; i++) {
        var c = campos[i], nm = nombre(c);
        nombres.push(nm || '(sin nombre)');
        if (es(c, CLAVES.oculto)) { c.parentNode.removeChild(c); continue; }
        if (!f.catpop && /categoria.*(social|popularidad)/.test(slug(nombre(c)))) { f.catpop = c; continue; }
        if (!f.alias && /^alias/.test(slug(nombre(c))) && !vacio(c)) f.alias = ((c.querySelector('.postprofile-field-content') || c).textContent || '').replace(/\s+/g, ' ').trim();   /* el campo sigue en el panel del avatar */
        if (!f.imgpost && slug(nombre(c)).replace(/-/g, '') === 'imagenpost') { f.imgpost = c; continue; }   /* campo "Imagen post" */
        var ex = tipoExtra(c);
        if (ex) { (f.extras = f.extras || []).push({ t: ex, f: c }); continue; }
        if (!f.playlist && esPlaylist(c)) f.playlist = c;
        else if (!f.icono && slug(nombre(c)).replace(/-/g, '') === 'icono120' && c.querySelector('img')) f.icono = c;
        else if (!f.frase && es(c, CLAVES.frase)) f.frase = c;
        else if (!f.poder && (slug(nombre(c)) === 'poder' || es(c, CLAVES.poder))) f.poder = c;
        else if (!f.pop && es(c, CLAVES.pop)) f.pop = c;
        else if (!f.auto && es(c, CLAVES.auto)) f.auto = c;
        else if (!f.conf && es(c, CLAVES.conf)) f.conf = c;
        else if (!f.imp1 && esImplante(c, 1)) f.imp1 = c;
        else if (!f.imp2 && esImplante(c, 2)) f.imp2 = c;
        else if (!f.inv && es(c, CLAVES.inv)) f.inv = c;
        else if (!f.med && es(c, CLAVES.med)) f.med = c;
      }
      if (!avisado) {
        avisado = true;
        try { console.log('[BTS] post: campos de perfil encontrados →', nombres.length ? nombres.join(' | ') : '(ninguno: el usuario no tiene campos rellenos)'); } catch (e) {}
      }

      /* categoría social (campo "Categoría social"): va junto al nombre, en lugar del rango.
         Si el usuario no ha elegido ninguna, se queda el rango nativo. */
      /* Bajo el nombre: «alias • categoría social». El <b> nativo del rango (p. ej. «user») no se muestra nunca. */
      var uBan = post.querySelector('.rtopicuser'), bRango = uBan ? uBan.querySelector('b') : null, cpTxt = '';
      if (f.catpop) {
        cpTxt = vacio(f.catpop) ? '' : ((f.catpop.querySelector('.postprofile-field-content') || f.catpop).textContent || '').replace(/\s+/g, ' ').trim();
        if (f.catpop.parentNode) f.catpop.parentNode.removeChild(f.catpop);
      }
      if (bRango && bRango.parentNode) bRango.parentNode.removeChild(bRango);
      var alTxt = f.alias && !/^(-+|—|–|n\/?a|ninguno|ninguna|sin alias)$/i.test(f.alias) ? f.alias : '';
      if (uBan && (alTxt || cpTxt) && !uBan.querySelector('.rtopicalias')) {
        var lin = el('span', 'rtopicalias');
        if (alTxt) lin.appendChild(el('span', 'rtopicalias__t', alTxt));
        if (cpTxt) { var cpB = el('b', '', cpTxt); cpB.setAttribute('data-catpop', slug(cpTxt)); lin.appendChild(cpB); }
        uBan.appendChild(lin);
      }

      /* icono -> cuadro del nombre */
      if (iconBox) {
        var img = f.icono && f.icono.querySelector('img');
        if (img) { iconBox.innerHTML = ''; iconBox.appendChild(img); iconBox.classList.add('tiene'); f.icono.parentNode.removeChild(f.icono); }
        else hueco(iconBox, '');
      }

      /* frase y poder debajo del avatar */
      if (frBox) {
        if (f.frase && !vacio(f.frase)) { frBox.appendChild(f.frase); frBox.classList.add('tiene'); }
        else { if (f.frase) f.frase.parentNode.removeChild(f.frase); hueco(frBox, 'sin frase'); }
      }
      /* imagen pequeña bajo la frase (campo "Imagen post"; tamaño máximo en --burnthesky-post-img-w/-h).
         Acepta una imagen en el campo o solo la dirección (URL) de la imagen. */
      if (f.imgpost) {
        var imP = f.imgpost.querySelector('img');
        if (!imP) {
          var urlP = ((f.imgpost.querySelector('.postprofile-field-content') || f.imgpost).textContent || '').trim();
          if (/^https?:\/\/\S+$/i.test(urlP)) { imP = document.createElement('img'); imP.src = urlP; imP.alt = ''; }
        }
        if (imP && frBox) {
          if (frBox.classList.contains('vacio')) { frBox.classList.remove('vacio'); frBox.textContent = ''; }
          var cajaP = el('div', 'rphrase__img'); cajaP.appendChild(imP);
          frBox.appendChild(cajaP); frBox.classList.add('tiene');
        }
        if (f.imgpost.parentNode) f.imgpost.parentNode.removeChild(f.imgpost);
      }
      if (poBox) {
        if (f.poder && !vacio(f.poder)) {
          var lb = f.poder.querySelector('.postprofile-field-label'); if (lb) lb.textContent = 'Poder:';
          poBox.appendChild(f.poder); poBox.classList.add('tiene');
        }
        else { if (f.poder) f.poder.parentNode.removeChild(f.poder); hueco(poBox, 'sin poder'); }
      }

      /* botones de contacto (perfil, MP, playlist) */
      contactos(post, f.playlist, f.extras);
      if (f.playlist && f.playlist.parentNode) f.playlist.parentNode.removeChild(f.playlist);

      /* barras Popularidad / Autocontrol / Confianza en el gobierno, debajo del poder */
      var yaBarras = post.querySelector('.rbars');
      if (yaBarras) yaBarras.parentNode.removeChild(yaBarras);
      var ancla = poBox || frBox || post.querySelector('.ravatar');
      if (ancla && ancla.parentNode) ancla.parentNode.insertBefore(barras(f), ancla.nextSibling);
      ['pop', 'auto', 'conf'].forEach(function (k) { if (f[k] && f[k].parentNode) f[k].parentNode.removeChild(f[k]); });

      /* paleta del mensaje según el color del grupo del autor */
      try {
        var nm0 = post.querySelector('.rtopicuser span'), cc = '';
        if (nm0) {
          var cs = [nm0].concat(Array.prototype.slice.call(nm0.querySelectorAll('a, strong, span, font, b')));
          for (var q = 0; q < cs.length && !cc; q++) {
            var col = (cs[q].style && cs[q].style.color) || cs[q].getAttribute('color') || '';
            if (col && aRgb(col) && !COLORES_NEUTROS.test(col)) cc = col;
          }
        }
        if (cc) aplicaPaleta(post, cc, 'mensaje', true);
      } catch (e) {}

      /* franja Mensajes · Dólares, entre el texto y el inventario */
      (function () {
        var vals = [], num = post.querySelector('.rpost-n');
        var nMsg = num ? num.textContent.replace(/[^\d.,]/g, '') : '';
        var cred = null, niv = null, msgF = null;
        for (var i2 = 0; i2 < campos.length; i2++) {
          var sl = slug(nombre(campos[i2]));
          if (!msgF && /^(mensajes?|posts?|n-de-mensajes)$/.test(sl)) msgF = campos[i2];
          else if (!cred && /credit|dolar|moneda|dinero/.test(sl)) cred = campos[i2];
          else if (!niv && /nivel-de-poder|nivel-poder|^nivel$/.test(sl)) niv = campos[i2];
        }
        function tx(c) { return c && !vacio(c) ? c.querySelector('.postprofile-field-content').textContent.replace(/\s+/g, ' ').trim() : ''; }
        if (!nMsg && msgF) nMsg = ((msgF.querySelector('.postprofile-field-content') || msgF).textContent.match(/[\d.,]+/) || [''])[0];
        if (nMsg) vals.push([nMsg, 'Mensajes']);
        if (tx(cred)) vals.push([tx(cred), (nombre(cred) || 'Dólares').replace(/:$/, '')]);
        var box = post.querySelector('.rpost-stats');
        if (!box && invBox) { box = el('div', 'rpost-stats'); invBox.parentNode.insertBefore(box, invBox); }
        if (box) {
          box.innerHTML = '';
          vals.forEach(function (v) {
            var it = el('div', 'rpost-stat');
            it.appendChild(el('b', 'rpost-stat__v', v[0])); it.appendChild(el('span', 'rpost-stat__l', v[1]));
            box.appendChild(it);
          });
          if (!vals.length) box.style.display = 'none';
        }
        [cred, niv, msgF].forEach(function (c) { if (c && c.parentNode) c.parentNode.removeChild(c); });
      })();

      /* implantes, inventario y medallero: ventana debajo del mensaje */
      var prem = premiosDe(post);
      if (invBox) {
        invBox.innerHTML = '';
        invBox.appendChild(ventana(f, prem));
        invBox.style.display = '';
        invBox.classList.add('tiene');
        if (!(f.imp1 && !vacio(f.imp1)) && !(f.imp2 && !vacio(f.imp2)) && !(f.inv && !vacio(f.inv)) && !(f.med && !vacio(f.med)) && !prem.length)
          invBox.classList.add('sin-datos');
        ['imp1', 'imp2', 'inv', 'med'].forEach(function (k) {
          if (f[k] && f[k].parentNode) f[k].parentNode.removeChild(f[k]);
        });
      }

      /* panel al pasar el ratón por el avatar: solo los datos de DATOS que el usuario rellena */
      var pc = post.querySelector('.ravatar .rprofilecontent');
      if (pc) {
        var filas = panelDatos(campos);
        pc.innerHTML = '';
        filas.forEach(function (x) { pc.appendChild(x); });
        if (!filas.length) pc.style.display = 'none';
      }

      /* Si el HTML del mensaje deja un <div> sin cerrar, Foroactivo mete la ficha (.postprofile) DENTRO del texto y se ve debajo, a todo el ancho.
         Se devuelve a su sitio (junto a .postbody, dentro de .rpostcontainer). Si pasa, avisa en la consola para localizar la tablilla. */
      (function () {
        var rc = post.querySelector('.rpostcontainer'), pp = post.querySelector('.postprofile');
        if (rc && pp && pp.parentNode !== rc) {
          try { console.warn('[BTS] La ficha del autor estaba dentro del mensaje (HTML sin cerrar). Se ha recolocado.', post.id); } catch (e) {}
          rc.appendChild(pp);
        }
      })();
      limpiaSaltos(post.querySelector('.postbody .content'));
      limpiaTablillas(post.querySelector('.postbody .content'));
      activaVideos(post.querySelector('.postbody .content'));
      /* MENSAJE LIMPIO (solo Authority): si el texto lleva [limpio], se oculta la ficha del autor.
         Para que lo pueda usar cualquiera, pon SOLO_STAFF = false. */
      (function () {
        var SOLO_STAFF = true;
        var cont = post.querySelector('.postbody .content');
        if (!cont || !/\[limpio\]/i.test(cont.innerHTML)) return;
        var cl = (post.getAttribute('data-bts-clase') || '').split('|')[0];
        if (SOLO_STAFF && cl !== 'Authority') return;
        cont.innerHTML = cont.innerHTML.replace(/\[limpio\]\s*(<br\s*\/?>\s*)?/gi, '');
        post.classList.add('bts-limpio');
      })();
    }
  }

  function tarde() { setTimeout(arrancar, 0); setTimeout(function () { try { limpiaFichas(); cajasCodigo(); navCategorias(); pestanasBtab(); pestanasBguia(); migasFlotantes(); limpiaPaginacion(); iconosPost(); botonesTema(); perfil(); premiosPerfil(); indiceV3(); bannerArriba(); foroVista(); } catch (e) {} }, 800); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tarde);
  else tarde();
}();

/* --- js-subforos.js --- */
(function(){
/* --- subforos: solo con lista de temas --- */
/* Las comprobaciones se hacen con el DOM listo: si el script carga en la cabecera, aún no existe nada. */
function btsRun(){
if (!document.querySelector('ul.topiclist.topics')) return;
/* Subforos: solo para los subforos.
   Marco .rbgimg en cabeceras y filas, y color del autor del último mensaje
   como --user-color de la fila. */
jQuery(document).ready(function() {

  $(".forumbg li.header dl.icon dt").html('<div class="rbgimg"></div><b>' + $(".forumbg li.header dl.icon dt").html() + '</b>');
  $("ul.topiclist li.row dl.icon").append('<div class="rbgimg"></div>');
  $("#info_open").css("display", "none");
  
  $('ul.topiclist.topics li.row').each(function( index ) {
    let color = $(this).find('dd.lastpost .color-groups').css('color');
     $(this).get(0).style.setProperty("--user-color", color);
  });
  
});

}
if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", btsRun); } else { btsRun(); }
})();
/* --- js-categorias.js --- */
/* Categorías: índice y páginas con subforos (lista de foros).
   Pasa el color del grupo de quien escribió el último mensaje a cada tarjeta
   como --user-color: la hoja lo usa para la franja lateral y el borde al pasar
   el ratón. Si el foro no tiene mensajes, no se pone nada y la hoja usa el
   rojo del tema.

   Patrón setInterval (no $(document).ready): en Foroactivo el orden de
   ejecución de los scripts no es fiable. Comprueba cada 100 ms, hasta 5 s. */
(function () {
  var intentos = 0;
  var t = setInterval(function () {
    intentos++;
    var filas = document.querySelectorAll(".forabg ul.topiclist.forums li.row");
    if (filas.length) {
      clearInterval(t);
      for (var i = 0; i < filas.length; i++) {
        var u = filas[i].querySelector("dd.lastpost .color-groups");
        if (!u) continue;
        var c = window.getComputedStyle(u).color;
        if (c) filas[i].style.setProperty("--user-color", c);
      }
    } else if (intentos > 50) {
      clearInterval(t);
    }
  }, 100);
})();
/* --- js-perfil.js --- */
/* Perfil: solo la página de perfil (la que lleva #rperfil).
   Reparte los campos del perfil en la ficha según el NOMBRE del campo
   (sin mayúsculas ni tildes), monta los huecos de inventario y medallero con
   marcadores vacíos, y convierte el campo "Música" en un reproductor.

   Música: [u]TÍTULO[/u][b]Artista[/b][i]https://youtu.be/ID[/i]
   El audio sale de un iframe de YouTube diminuto que solo se crea al pulsar
   el botón; nada suena sin que el visitante lo pida. */
(function () {
  /* ---- Perfil nativo ------------------------------------------------------
     Si la plantilla profile_view_body NO está instalada (o no se aplica), se
     lee el perfil que pinta Foroactivo (pares "Etiqueta : valor") y se monta
     la ficha encima; lo nativo queda oculto, no borrado. */
  var MARCADO = "<div class=\"rperfil\" id=\"rperfil\"> <div class=\"rperfil__top\"> <span class=\"rperfil__clock\" aria-hidden=\"true\"></span> <span class=\"rperfil__last\">Última conexión: <b><span data-bind=\"ultima\"></span></b></span> <span class=\"rperfil__online\"><span data-bind=\"estatus\"></span></span> </div> <div class=\"rperfil__cols\"> <div class=\"rperfil__avatar\"> <div class=\"rperfil__avatarimg\"><span data-bind=\"avatar\"></span></div> <div class=\"rperfil__seud\" data-slot=\"seudonimo\" data-label=\"User\"></div> </div> <div class=\"rperfil__main\"> <div class=\"rperfil__id\" data-nombre=\"\"> <div class=\"rperfil__idicon\" aria-hidden=\"true\"></div> <div class=\"rperfil__idtxt\"> <h1 class=\"rperfil__alias\" data-slot=\"alias\"><span data-bind=\"usuario\"></span></h1> </div> </div> <div class=\"rperfil__nicks\" data-slot=\"apodos\" data-label=\"Apodos\"></div> <div class=\"rperfil__tiles\"> <div class=\"rtile\" data-slot=\"edad\" data-label=\"Edad\"></div> <div class=\"rtile\" data-slot=\"lugar\" data-label=\"Lugar de nacimiento / Nacionalidad\"></div> <div class=\"rtile\" data-slot=\"ocupacion\" data-label=\"Ocupación\"></div> <div class=\"rtile\" data-slot=\"sentimental\" data-label=\"Estado sentimental\" data-opcional=\"1\"></div> <div class=\"rtile\" data-slot=\"economico\" data-label=\"Nivel económico\" data-opcional=\"1\"></div> <div class=\"rtile\" data-slot=\"orientacion\" data-label=\"Orientación sexual\" data-opcional=\"1\"></div> <div class=\"rtile\" data-slot=\"faccion\" data-label=\"Afiliación\"></div> <div class=\"rtile\" data-slot=\"faceclaim\" data-label=\"Faceclaim / Played by\"></div> <div class=\"rtile\" data-slot=\"alianza\" data-label=\"Alianza\"></div> <div class=\"rtile rtile--wide\" data-slot=\"ubicacion\" data-label=\"Ubicación\"></div> </div> <div class=\"rperfil__stats\"> <div class=\"rstat\" data-slot=\"clase\" data-label=\"Clase\"></div> <div class=\"rstat\" data-slot=\"creditos\" data-label=\"Dólares\"></div> </div> <div class=\"rperfil__powers-wrap\"> <h3>Poderes</h3> <div class=\"rperfil__powers\" data-slot=\"poderes\"></div> </div> <blockquote class=\"rperfil__quote\" data-slot=\"frase\"></blockquote> </div> <div class=\"rperfil__side\"> <div class=\"rperfil__now\" data-slot=\"musica\"> <span class=\"rperfil__song\"></span> <span class=\"rperfil__artist\"></span> <button type=\"button\" class=\"rperfil__play\" aria-label=\"Reproducir\" aria-pressed=\"false\"></button> </div> <div class=\"rperfil__banner\" data-slot=\"banner\"></div> <div class=\"rperfil__actions\"> <a href=\"#BUSCAR#\" title=\"Buscar sus mensajes\">Mensajes</a> <a href=\"#EDITAR#\" title=\"Editar perfil\">Editar</a> <button type=\"button\" class=\"rdate rdate--cake\" data-slot=\"nacimiento\" data-label=\"Fecha de nacimiento\" data-short=\"Nacimiento · \"><span class=\"rdate__ico\"></span><span class=\"rdate__tip\"></span></button> <button type=\"button\" class=\"rdate rdate--cal\" data-slot=\"inscripcion\" data-label=\"Fecha de inscripción\" data-short=\"Inscripción · \" data-fallback=\"#INSCRIPCION#\"><span class=\"rdate__ico\"></span><span class=\"rdate__tip\"></span></button> <span class=\"rperfil__contact\"><a href=\"#MP#\" title=\"Mensaje privado\">MP</a></span> </div> </div> </div> <div class=\"rperfil__foot\"> <span class=\"rperfil__stat\"><b><span data-bind=\"mensajes\"></span></b> mensajes escritos</span> </div> <div class=\"rinv\"> <div class=\"rinv__head\">Inventario y medallero</div> <div class=\"rinv__cols\"> <section class=\"rinv__box rinv__box--imp\"> <h3>Implantes</h3> <div class=\"rinv__implants\"> <div class=\"rimp\" data-slot=\"implante1\" data-label=\"Implante 01\"></div> <div class=\"rimp\" data-slot=\"implante2\" data-label=\"Implante 02\"></div> </div> </section> <section class=\"rinv__box\"> <h3>Inventario</h3> <div class=\"rinv__grid\" data-slot=\"inventario\" data-min=\"12\"></div> </section> <section class=\"rinv__box\"> <h3>Medallero</h3> <div class=\"rinv__grid\" data-slot=\"medallero\" data-min=\"12\"></div> </section> </div> </div> <div class=\"rperfil__extra\" id=\"rperfil-extra\"></div> <div id=\"rperfil-campos\" hidden></div> </div>";

  function nativo() {
    var main = document.getElementById("main-content") || document.getElementById("content") || document.body;
    var mu = location.pathname.match(/^\/u(\d+)/);
    if (!mu || !main || main.querySelector("#rperfil")) return null;

    /* Foroactivo guarda dos versiones de cada valor: .field_uneditable (el texto)
       y .field_editable (el formulario oculto de edición). Solo vale la primera. */
    var valor = function (el) { return el.querySelector(".field_uneditable") || el; };
    var pares = [];
    var tomar = function (lab, val, caja) {
      var l = (lab.textContent || "").replace(/\s*:\s*$/, "").replace(/\s+/g, " ").trim();
      if (!l || l.length > 60) return;
      pares.push({ raw: l, el: val, caja: caja });
    };
    main.querySelectorAll("dl").forEach(function (dl) {
      var dts = dl.querySelectorAll(":scope > dt");
      dts.forEach(function (dt) {
        var dd = dt.nextElementSibling;
        if (dd && dd.tagName === "DD") tomar(dt, dd, dl);
      });
    });
    if (pares.length < 2) {
      main.querySelectorAll("tr").forEach(function (tr) {
        var td = tr.children;
        if (td.length === 2) tomar(td[0], td[1], tr);
      });
    }
    var claves = ["edad", "alias", "medallero", "inventario", "poderes", "facción", "ocupación", "ubicación"];
    var vistos = 0;
    pares.forEach(function (p) { if (claves.indexOf(p.raw.toLowerCase()) > -1) vistos++; });
    if (vistos < 2) return null;

    /* contenedor nativo a ocultar: el hijo directo de main que contiene los pares */
    var primero = pares[0].caja, envoltorio = primero;
    while (envoltorio.parentNode && envoltorio.parentNode !== main) envoltorio = envoltorio.parentNode;
    if (envoltorio.parentNode !== main) return null;

    var id = mu[1];
    var titulo = (main.querySelector("h1") || document.querySelector("h1") || {}).textContent || "";
    var nombre = (titulo.split("::")[1] || "").replace(/\(.*\)/, "").trim();
    if (!nombre) {
      var m1 = main.textContent.match(/Todo sobre\s+([^\n\r]+?)\s{2,}/);
      nombre = m1 ? m1[1].trim() : "";
    }
    var enlinea = /\(\s*en l[ií]nea\s*\)/i.test(main.textContent);

    var cont = document.createElement("div");
    var html = MARCADO.replace("#BUSCAR#", "/search?search_author=" + encodeURIComponent(nombre) + "&show_results=posts")
      .replace("#EDITAR#", "/profile?mode=editprofile&u=" + id)
      .replace("#MP#", "/privmsg?mode=post&u=" + id)
      .replace("#INSCRIPCION#", "");
    cont.innerHTML = html;
    var root = cont.firstElementChild;

    var dato = function (re) {
      for (var i = 0; i < pares.length; i++) if (re.test(pares[i].raw.toLowerCase())) return valor(pares[i].el);
      return null;
    };
    var ligar = function (nom, fn) { root.querySelectorAll('[data-bind="' + nom + '"]').forEach(fn); };

    ligar("usuario", function (e) { e.textContent = nombre; });
    var idN = root.querySelector(".rperfil__id"); if (idN) idN.setAttribute("data-nombre", nombre);
    ligar("estatus", function (e) { e.textContent = enlinea ? "● En línea" : ""; });
    /* total de mensajes (campo nativo "Mensajes") para el pie del perfil */
    var men = dato(/^(total de )?(mensajes|posts?)\b/);
    var nMen = men ? (men.textContent.match(/\d[\d.,]*/) || [""])[0] : "";
    if (!nMen) { var mm = main.textContent.match(/(?:Mensajes|Posts)\s*:?\s*(\d[\d.,]*)/i); if (mm) nMen = mm[1]; }
    try { console.log("[BTS] perfil: mensajes →", nMen || "no encontrado", "· etiquetas:", pares.map(function (p) { return p.raw; }).join(" | ")); } catch (e0) {}
    ligar("mensajes", function (e) { e.textContent = nMen; });

    /* avatar: la primera imagen grande que no sea contenido de un campo */
    var av = main.querySelector("#profile-advanced-right .module img:not([src*='empty.gif'])");
    main.querySelectorAll("img").forEach(function (im) {
      if (av) return;
      for (var i = 0; i < pares.length; i++) if (pares[i].el.contains(im)) return;
      var w = im.width || im.offsetWidth || parseInt(im.getAttribute("width"), 10) || 0;
      if (w >= 80) av = im;
    });
    ligar("avatar", function (e) {
      if (!av) return;
      var im = new Image();
      im.alt = av.alt || "";
      im.src = av.getAttribute("data-src") || av.currentSrc || av.src;
      e.appendChild(im);
    });

    ligar("estatus2", function (e) {
      e.textContent = enlinea ? "En línea" : "Desconectado";
      if (e.parentNode && e.parentNode.parentNode) e.parentNode.parentNode.classList.toggle("is-on", enlinea);
    });

    var ult = dato(/^(última|ultima) (visita|conexión|conexion)/);
    /* "Última conexión": el valor sale de "Tu última visita fue: ..." (el <p> de
       la parte alta de la página); si no existe, del campo "Última visita". */
    var visita = null;
    main.querySelectorAll("p").forEach(function (q) {
      if (!visita && /^\s*Tu .ltima visita/i.test(q.textContent)) visita = q;
    });
    var fecha = "";
    if (visita) fecha = visita.textContent.replace(/\s+/g, " ").replace(/^\s*Tu .ltima visita fue\s*:?\s*/i, "").trim();
    else if (ult) fecha = ult.textContent.trim();
    ligar("ultima", function (e) {
      if (fecha) e.textContent = fecha; else if (e.parentNode) e.parentNode.style.display = "none";
    });
    if (visita) visita.style.display = "none";

    /* los pares pasan al volcado genérico; Estatus y Mensajes ya se usaron */
    var vol = root.querySelector("#rperfil-campos");
    pares.forEach(function (p) {
      var k = p.raw.toLowerCase();
      if (/^(mensajes|estatus|última visita|ultima visita)$/.test(k)) return;
      var f = document.createElement("div"); f.className = "rpf";
      var l = document.createElement("span"); l.className = "rpf-l"; l.textContent = p.raw;
      var c = document.createElement("div"); c.className = "rpf-c"; c.innerHTML = valor(p.el).innerHTML;
      f.appendChild(l); f.appendChild(c); vol.appendChild(f);
    });

    /* enlaces de administración ("Administrar el usuario : Perfil") a los botones */
    var acciones = root.querySelector(".rperfil__actions");
    main.querySelectorAll("a[href]").forEach(function (a) {
      var tx = (a.parentNode && a.parentNode.textContent || "").trim();
      if (/^Administrar/i.test(tx) && !envoltorio.isSameNode(a) && acciones) {
        var b = a.cloneNode(true); b.textContent = "Admin"; b.title = tx; acciones.insertBefore(b, acciones.firstChild);
      }
    });

    envoltorio.parentNode.insertBefore(root, envoltorio);
    envoltorio.setAttribute("data-bts-oculto", "1");
    envoltorio.style.display = "none";
    var derecha = document.getElementById("profile-advanced-right");
    if (derecha) { derecha.setAttribute("data-bts-oculto", "1"); derecha.style.display = "none"; }
    return root;
  }

  function run() {
    var root = document.getElementById("rperfil") || nativo();
    if (!root || root.getAttribute("data-ready")) return;
    root.setAttribute("data-ready", "1");

    var norm = function (s) {
      return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "")
        .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    };

    /* Qué nombres de campo van a cada hueco (ya normalizados). */
    var SINONIMOS = {
      apodos: ["apodos", "apodo", "nicknames", "nickname"],
      alias: ["alias", "alter ego", "alias superheroe", "superheroe", "alias de superheroe", "alias de superheroe alter ego", "alias superheroe alter ego"],
      edad: ["edad"],
      orientacion: ["orientacion", "orientacion sexual"],
      sentimental: ["estado sentimental", "sentimental", "estado civil"],
      ocupacion: ["ocupacion", "profesion", "trabajo"],
      faccion: ["afiliacion", "afiliacion organizacion grupo", "faccion", "equipo", "grupo", "faccion equipo grupo", "faccion equipo o grupo"],
      alianza: ["alianza", "duo", "dupla", "pareja", "alianza duo dupla pareja", "alianza duo dupla o pareja"],
      ubicacion: ["ubicacion", "residencia", "lugar"],
      frase: ["frase", "cita", "lema"],
      banner: ["banner", "banner imagen", "banner pequeno", "cabecera"],
      musica: ["musica", "cancion", "tema musical"],
      poderes: ["poder perfil", "poderes", "poder", "habilidades"],
      clase: ["clase"],
      lugar: ["lugar de nacimiento nacionalidad", "lugar de nacimiento", "nacionalidad", "lugar nacionalidad", "origen"],
      economico: ["nivel economico", "nivel socioeconomico", "estatus economico", "economia"],
      faceclaim: ["faceclaim played by", "faceclaim", "played by", "face claim", "fc"],
      seudonimo: ["user", "seudonimo", "seudonimos", "pseudonimo"],
      creditos: ["dolares", "dolar", "creditos", "credito"],
      nacimiento: ["fecha de nacimiento", "fecha nacimiento", "nacimiento", "cumpleanos"],
      inscripcion: ["fecha de inscripcion", "fecha inscripcion", "inscripcion", "fecha de registro"],
      implante1: ["implante 1", "implante 01", "implante i", "implante uno"],
      implante2: ["implante 2", "implante 02", "implante ii", "implante dos"],
      inventario: ["inventario"],
      medallero: ["medallero", "medallas"]
    };

    /* 1. Leer los campos volcados por la plantilla */
    var campos = [];
    root.querySelectorAll("#rperfil-campos .rpf").forEach(function (f) {
      var l = f.querySelector(".rpf-l"), c = f.querySelector(".rpf-c");
      if (!l || !c) return;
      campos.push({ raw: l.textContent.replace(/\s*:\s*$/, "").trim(), key: norm(l.textContent), el: c, used: false });
    });

    /* Respaldo por parte del nombre (tolera erratas: "inscriptión", "nacimento"...) */
    var PARCIAL = { banner: /^banner/, lugar: /nacionalidad|lugar.*nacim/, economico: /economic/, faccion: /afiliac/, nacimiento: /nacim|cumple/, inscripcion: /inscri|registro/, creditos: /dolar|credit/ };
    function buscar(slot) {
      var syn = SINONIMOS[slot] || [slot], i;
      for (i = 0; i < campos.length; i++) {
        if (campos[i].used) continue;
        if (syn.indexOf(campos[i].key) > -1) { campos[i].used = true; return campos[i]; }
      }
      if (PARCIAL[slot]) {
        for (i = 0; i < campos.length; i++) {
          if (!campos[i].used && PARCIAL[slot].test(campos[i].key)) { campos[i].used = true; return campos[i]; }
        }
      }
      return null;
    }
    var vacio = function (el) {
      return !el || (!el.querySelector("img") && !el.textContent.replace(/[\s -]+/g, "").length);
    };

    /* 2. Huecos de texto: apodos, alias, tiles y frase */
    root.querySelectorAll("[data-slot]").forEach(function (hueco) {
      var slot = hueco.getAttribute("data-slot");
      if (/^(musica|banner|implante1|implante2|inventario|medallero|poderes|nacimiento|inscripcion)$/.test(slot)) return;
      var c = buscar(slot);
      var tiene = c && !vacio(c.el);
      if (slot === "alias") { if (tiene) hueco.innerHTML = c.el.innerHTML; return; }
      if (slot === "seudonimo") {
        if (!tiene) { hueco.classList.add("is-empty"); return; }
        hueco.innerHTML = "<span class=\"rperfil__seudl\">User:</span> <span class=\"rperfil__seudv\">" + c.el.innerHTML + "</span>";
        return;
      }
      if (slot === "apodos") {
        if (!tiene) { hueco.classList.add("is-empty"); return; }
        var partes = c.el.textContent.split(/[,;\/|·•\n]+/).map(function (s) { return s.trim(); }).filter(function (s) { return s && !/^(-+|—|–|n\/?a|ninguno|ninguna|sin apodos?|none)$/i.test(s); });
        if (!partes.length) { hueco.classList.add("is-empty"); return; }
        hueco.innerHTML = "";
        partes.forEach(function (p) { var s = document.createElement("span"); s.textContent = p; hueco.appendChild(s); });
        return;
      }
      if (slot === "frase") {
        if (tiene) hueco.innerHTML = c.el.innerHTML; else hueco.classList.add("is-empty");
        return;
      }
      /* tile: etiqueta + valor */
      var etiqueta = hueco.getAttribute("data-label") || slot;
      var l = document.createElement("span"); l.className = "rtile__l"; l.textContent = etiqueta;
      var v = document.createElement("span"); v.className = "rtile__v";
      if (!tiene && hueco.hasAttribute("data-opcional")) { if (hueco.parentNode) hueco.parentNode.removeChild(hueco); return; }   /* dato "(Opcional)" sin rellenar: no se muestra */
      if (tiene) v.innerHTML = c.el.innerHTML; else { v.textContent = "—"; hueco.classList.add("is-empty"); }
      hueco.innerHTML = "";
      hueco.appendChild(v); hueco.appendChild(l);
    });

    /* 2b. Poderes: una etiqueta por poder (separados por coma, punto y coma,
       barra, salto de línea o viñeta) */
    var hp = root.querySelector('[data-slot="poderes"]');
    if (hp) {
      var cp = buscar("poderes");
      if (cp && !vacio(cp.el)) {
        var tmp = cp.el.cloneNode(true);
        tmp.querySelectorAll("br").forEach(function (b) { b.replaceWith(document.createTextNode("\n")); });
        var lista = tmp.textContent.split(/[,;\/|·•\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
        hp.innerHTML = "";
        lista.forEach(function (x) { var e = document.createElement("span"); e.textContent = x; hp.appendChild(e); });
      } else hp.classList.add("is-empty");
    }

    /* 2c. Fechas: solo se ven al pasar el ratón (o enfocar con teclado) por el botón */
    ["nacimiento", "inscripcion"].forEach(function (slot) {
      var bt = root.querySelector('[data-slot="' + slot + '"]');
      if (!bt) return;
      var cf = buscar(slot);
      var txt = cf && !vacio(cf.el) ? cf.el.textContent.replace(/\s+/g, " ").trim() : (bt.getAttribute("data-fallback") || "").replace(/^\{.*\}$/, "").trim();
      var tip = bt.querySelector(".rdate__tip");
      if (tip) tip.textContent = (bt.getAttribute("data-short") || "") + (txt || "Sin fecha");
      bt.setAttribute("aria-label", (bt.getAttribute("data-label") || slot) + ": " + (txt || "sin fecha"));
      if (!txt) bt.classList.add("is-empty");
    });

    /* 3. Banner pequeño: imagen del campo, o una URL escrita a mano */
    var hb = root.querySelector('[data-slot="banner"]');
    if (hb) {
      var cb = buscar("banner");
      var src = "";
      if (cb) {
        var im = cb.el.querySelector("img");
        if (im) src = im.getAttribute("src");
        else { var m = cb.el.textContent.match(/https?:\/\/\S+/); if (m) src = m[0]; }
      }
      if (src) { hb.style.backgroundImage = 'url("' + src.replace(/"/g, "%22") + '")'; hb.classList.add("has-img"); }
      else hb.classList.add("is-empty");
    }

    /* 4. Implantes: icono + nombre/descripción, o hueco vacío */
    ["implante1", "implante2"].forEach(function (slot) {
      var h = root.querySelector('[data-slot="' + slot + '"]');
      if (!h) return;
      var c = buscar(slot);
      var etiqueta = h.getAttribute("data-label") || "Implante";
      h.innerHTML = "";
      var ico = document.createElement("div"); ico.className = "rimp__ico";
      var txt = document.createElement("div"); txt.className = "rimp__txt";
      var n = document.createElement("span"); n.className = "rimp__n"; n.textContent = etiqueta;
      txt.appendChild(n);
      if (c && !vacio(c.el)) {
        var im2 = c.el.querySelector("img");
        if (im2) ico.appendChild(im2.cloneNode(true)); else ico.classList.add("is-blank");
        var resto = c.el.cloneNode(true);
        resto.querySelectorAll("img").forEach(function (x) { x.remove(); });
        var d = document.createElement("span"); d.className = "rimp__d";
        d.innerHTML = resto.innerHTML.trim() || "Instalado";
        txt.appendChild(d);
        h.classList.add("is-on");
      } else {
        ico.classList.add("is-blank");
        var d2 = document.createElement("span"); d2.className = "rimp__d"; d2.textContent = "Sin implante";
        txt.appendChild(d2);
      }
      h.appendChild(ico); h.appendChild(txt);
    });

    /* 5. Inventario y medallero: una casilla por imagen + marcadores vacíos */
    ["inventario", "medallero"].forEach(function (slot) {
      var h = root.querySelector('[data-slot="' + slot + '"]');
      if (!h) return;
      var c = buscar(slot);
      var min = parseInt(h.getAttribute("data-min"), 10) || 12;
      h.innerHTML = "";
      var n = 0;
      if (c) {
        /* [img]url[/img] Nombre -> el texto tras cada imagen es su nombre (tooltip) */
        var noms = [], act = null;
        (function rec(nd) {
          Array.prototype.forEach.call(nd.childNodes, function (x) {
            if (x.nodeType === 3) { if (act) act.t += x.nodeValue; }
            else if (x.nodeType === 1) {
              if (x.tagName === "BR") act = null;
              else if (x.tagName === "IMG") { act = { img: x, t: "" }; noms.push(act); }
              else if (x.querySelector && x.querySelector("img")) {
                if (x.tagName === "A") { act = { img: x.querySelector("img"), t: "" }; noms.push(act); } else rec(x);
              } else if (act) act.t += x.textContent;
            }
          });
        })(c.el);
        c.el.querySelectorAll("img").forEach(function (img) {
          var cas = document.createElement("div"); cas.className = "rslot is-on";
          var a = img.closest("a");
          cas.appendChild((a && c.el.contains(a) ? a : img).cloneNode(true));
          var o = noms.filter(function (q) { return q.img === img; })[0];
          var t = o ? o.t.replace(/\s+/g, " ").trim() : "";
          if (t) { cas.title = t; cas.setAttribute("data-nombre", t); }
          h.appendChild(cas); n++;
        });
      }
      var total = Math.max(min, Math.ceil(n / 6) * 6);
      for (var i = n; i < total; i++) {
        var e = document.createElement("div"); e.className = "rslot"; e.setAttribute("aria-hidden", "true"); h.appendChild(e);
      }
    });

    /* 6. Música
       Formato del campo:  [u]TÍTULO[/u][b]Artista[/b][i]https://youtu.be/ID[/i]
       Sirve tanto si el campo interpreta el BBCode (llega como <u>/<strong>/<em>)
       como si lo deja en texto crudo (los campos de una línea no lo interpretan). */
    var hm = root.querySelector('[data-slot="musica"]');
    if (hm) {
      var cm = buscar("musica");
      var titulo = "", artista = "", url = "", id = "";
      if (cm && !vacio(cm.el)) {
        var crudo = cm.el.textContent.replace(/ /g, " ");
        var bb = function (t) { var m = crudo.match(new RegExp("\\[" + t + "\\]([\\s\\S]*?)\\[/" + t + "\\]", "i")); return m ? m[1].trim() : ""; };
        var u = cm.el.querySelector("u, [style*='underline']");
        var b = cm.el.querySelector("strong, b");
        titulo = bb("u") || (u ? u.textContent.trim() : "");
        artista = bb("b") || (b ? b.textContent.trim() : "");
        var a2 = cm.el.querySelector("a[href]");
        url = (a2 && a2.getAttribute("href")) || crudo;
        var m = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^\s\]\)]*&)?v=|embed\/|shorts\/|live\/)|[?&]v=)([\w-]{11})/) ||
                crudo.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^\s\]\)]*&)?v=|embed\/|shorts\/|live\/)|[?&]v=)([\w-]{11})/);
        id = m ? m[1] : "";
      }
      if (!id) {
        hm.classList.add("is-empty");
      } else {
        hm.querySelector(".rperfil__song").textContent = titulo || "Sin título";
        hm.querySelector(".rperfil__artist").textContent = artista;
        var btn = hm.querySelector(".rperfil__play");
        var jug = null, listo = false, quiere = false;
        var estado = function (suena) {
          btn.setAttribute("aria-pressed", suena ? "true" : "false");
          btn.setAttribute("aria-label", suena ? "Pausar" : "Reproducir");
          hm.classList.toggle("is-playing", !!suena);
        };

        /* Hueco del reproductor: 200x200 fuera de pantalla (YouTube no reproduce
           si el reproductor es diminuto u oculto con display/visibility). */
        var hueco = document.createElement("div");
        hueco.className = "rperfil__yt";
        var diana = document.createElement("div");
        hueco.appendChild(diana);
        hm.appendChild(hueco);

        var crear = function () {
          if (jug || !window.YT || !YT.Player) return;
          jug = new YT.Player(diana, {
            width: 200, height: 200, videoId: id,
            playerVars: { controls: 0, playsinline: 1, rel: 0, modestbranding: 1, loop: 1, playlist: id, origin: location.origin },
            events: {
              onReady: function () { listo = true; if (quiere) { jug.playVideo(); } },
              onStateChange: function (e) {
                if (e.data === 1) estado(true);
                else if (e.data === 2 || e.data === 0 || e.data === 5) estado(false);
              },
              onError: function () {
                hm.classList.add("is-error");
                hm.querySelector(".rperfil__artist").textContent = "No se reproduce aquí · pulsa para abrir en YouTube";
                estado(false);
              }
            }
          });
        };
        /* La API de YouTube se carga una sola vez, aunque haya varios reproductores */
        if (window.YT && YT.Player) crear();
        else {
          var previo = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = function () { if (previo) { try { previo(); } catch (e) {} } crear(); };
          if (!document.getElementById("bts-yt-api")) {
            var sc = document.createElement("script");
            sc.id = "bts-yt-api"; sc.src = "https://www.youtube.com/iframe_api"; sc.async = true;
            document.head.appendChild(sc);
          }
        }

        btn.addEventListener("click", function () {
          if (hm.classList.contains("is-error")) { window.open("https://youtu.be/" + id, "_blank", "noopener"); return; }
          if (!jug || !listo) { quiere = true; estado(true); return; }   /* aún cargando: sonará al estar listo */
          var st = jug.getPlayerState();
          if (st === 1 || st === 3) { quiere = false; jug.pauseVideo(); estado(false); }
          else { quiere = true; jug.playVideo(); estado(true); }
        });
      }
    }

    /* 7. Los campos sin hueco (enlaces, barras, poderes) se colocan bajo el avatar: lo hace js-post.js */
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
/* --- js-limpieza.js --- */
/* Quita el texto por defecto de Foroactivo: "Tu última visita fue…", "Fecha y hora actual…"
   y la tira de enlaces (mensajes desde la última visita, tus mensajes, sin respuesta,
   marcar foros como leídos). Espera al DOM porque el script va en <head>. */
(function () {
  function limpiar() {
    var main = document.getElementById("main-content") || document.body;
    var hide = function (el) { if (el && el.style) el.style.display = "none"; };

    /* 1. Párrafos de texto suelto */
    main.querySelectorAll("p").forEach(function (p) {
      if (p.closest("#rperfil")) return;
      var t = p.textContent.replace(/\s+/g, " ").trim();
      if (/^Tu .ltima visita fue/i.test(t) || /^Fecha y hora actual/i.test(t)) hide(p);
    });

    /* 2. Tira de enlaces: se oculta el contenedor más alto que solo contenga esos enlaces */
    var SEL = 'a[href*="search_id=newposts"], a[href*="search_id=egosearch"], a[href*="search_id=unanswered"], a[href*="mark=forums"]';
    var enlaces = main.querySelectorAll(SEL);
    if (!enlaces.length) return;
    var esDelSet = function (a) { return a.matches(SEL); };
    var soloEnlaces = function (el) {
      var as = el.querySelectorAll("a");
      for (var i = 0; i < as.length; i++) if (!esDelSet(as[i])) return false;
      var resto = el.cloneNode(true);
      resto.querySelectorAll("a").forEach(function (a) { a.remove(); });
      return !resto.textContent.replace(/[\s|·•\-–—:,]+/g, "").length && !resto.querySelector("img, form, input");
    };
    enlaces.forEach(function (a) {
      if (a.closest("#rperfil, .rdb, #cp-main")) return;
      var el = a;
      while (el.parentElement && el.parentElement !== main && soloEnlaces(el.parentElement)) el = el.parentElement;
      hide(el);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", limpiar);
  else limpiar();
})();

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
  var RAIL_URL_MAPA = "/h1-mapa";   // página HTML del mapa; si se deja vacío busca un enlace llamado "Mapa"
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

/* --- js-miembros.js --- */
/* Lista de miembros (/memberlist): convierte la tabla en tarjetas.
   El grupo de cada miembro se deduce del color de su nombre (el que le pone Foroactivo
   según su grupo): se compara con los colores de GRUPOS y la tarjeta toma el color y el
   nombre del grupo. Si un color no coincide con ninguno, la tarjeta usa ese mismo color
   sin nombre de grupo. La tabla original se oculta (no se borra) para no romper nada.
   Si cambias el color de un grupo en el panel, cámbialo también aquí. */
(function () {
  /* Los grupos del foro son las clases S/A/B/C/D/E/V. El color de cada grupo en el panel
     debe ser el de esta tabla (y el de CLASES en js-post.js). */
  var GRUPOS = [
    ['Authority', '#571919'], ['Clase S · Excepcional', '#D6AD68'], ['Clase A · Superior', '#C77B55'],
    ['Clase B · Avanzado', '#B77AC4'], ['Clase C · Limitado', '#72A995'], ['Clase D · En entrenamiento', '#9290D4'],
    ['Clase E · No revelado', '#8DB2B5'], ['Clase V · Villano', '#C85B70'], ['Missing', '#9296AA']
  ];

  /* Cuentas que deben mostrarse en un grupo concreto aunque su nombre salga con otro color
     (por ejemplo la cuenta admin, que está en todos los grupos): "Nombre": "Grupo". */
  var FORZAR = { "Faceless": "Authority" };

  function iniciar() {
    var tabla = document.getElementById('memberlist') || document.querySelector('table#memberlist');
    if (!tabla || tabla.getAttribute('data-bts-m')) return;

    function rgb(c) {
      if (!c) return null;
      var m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
      if (m) { var h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]; return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
      m = c.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i);
      return m ? [+m[1], +m[2], +m[3]] : null;
    }
    function grupoDe(color) {
      var a = rgb(color), mejor = null, dist = 1e9;
      if (!a) return null;
      GRUPOS.forEach(function (g) {
        var b = rgb(g[1]), d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
        if (d < dist) { dist = d; mejor = g; }
      });
      return dist <= 24 ? mejor : null;
    }

    var filas = tabla.querySelectorAll('tr'), cab = [], datos = [];
    Array.prototype.forEach.call(filas, function (tr) {
      var ths = tr.querySelectorAll('th');
      if (ths.length && !cab.length) { cab = Array.prototype.map.call(ths, function (t) { return (t.textContent || '').trim().toLowerCase(); }); return; }
      if (ths.length) return;
      var link = Array.prototype.filter.call(tr.querySelectorAll('a[href]'), function (a) { return /\/u\d+/.test(a.getAttribute('href') || '') && a.textContent.trim(); })[0];
      if (!link) return;
      var celdas = tr.children, sp = link.querySelector('[style*="color"], font[color]');
      var color = (sp && (sp.style.color || sp.getAttribute('color'))) || link.style.color || link.getAttribute('color') || '';
      var img = null, imgs = tr.querySelectorAll('img');
      for (var i = 0; i < imgs.length && !img; i++) {
        var s = imgs[i].getAttribute('src') || '';
        if (s && !/rank|icon_|_icon|status|forum_ico|spacer|blank|\/images\/(?!avatar)/i.test(s)) img = imgs[i];
      }
      var dato = {};
      Array.prototype.forEach.call(celdas, function (td, k) {
        var h = cab[k] || '', t = (td.textContent || '').replace(/\s+/g, ' ').trim();
        if (/mensaj|post/.test(h)) dato.mensajes = t;
        else if (/regist|inscrip|unid|desde/.test(h)) dato.desde = t;
        else if (/visita|activ|conex/.test(h)) dato.visita = t;
      });
      datos.push({ nombre: link.textContent.replace(/ /g, ' ').trim(), href: link.getAttribute('href'), color: color, img: img ? img.getAttribute('src') : '', d: dato });
    });
    if (!datos.length) return;

    var rej = document.createElement('div'); rej.className = 'rmiembros';
    datos.forEach(function (m) {
      var g = grupoDe(m.color), c = g ? g[1] : (rgb(m.color) ? m.color : '');
      for (var fz in FORZAR) { if (fz.toLowerCase() === m.nombre.toLowerCase()) { var gf = GRUPOS.filter(function (x) { return x[0].toLowerCase() === FORZAR[fz].toLowerCase(); })[0]; if (gf) { g = gf; c = gf[1]; } } }
      var a = document.createElement('a'); a.className = 'rmiembro'; a.href = m.href;
      if (c) a.style.setProperty('--g', c);
      if (g) a.setAttribute('data-grupo', g[0].toLowerCase());
      var f = document.createElement('div'); f.className = 'rmiembro__foto';
      if (m.img) { var im = document.createElement('img'); im.src = m.img; im.alt = ''; im.loading = 'lazy'; f.appendChild(im); }
      else { f.textContent = (m.nombre || '?').charAt(0).toUpperCase(); f.className += ' sin-foto'; }
      var t = document.createElement('div'); t.className = 'rmiembro__txt';
      var gr = document.createElement('span'); gr.className = 'rmiembro__grupo'; gr.textContent = g ? g[0] : '';
      var n = document.createElement('strong'); n.className = 'rmiembro__nombre'; n.textContent = m.nombre;
      var meta = document.createElement('span'); meta.className = 'rmiembro__meta';
      var bits = []; if (m.d.mensajes) bits.push(m.d.mensajes + ' mensajes'); if (m.d.desde) bits.push('desde ' + m.d.desde);
      meta.textContent = bits.join(' · ');
      t.appendChild(gr); t.appendChild(n); t.appendChild(meta);
      a.appendChild(f); a.appendChild(t);
      rej.appendChild(a);
    });
    tabla.setAttribute('data-bts-m', '1');
    tabla.parentNode.insertBefore(rej, tabla);
    tabla.style.display = 'none';
    try { console.log('[BTS] miembros: ' + datos.length + ' tarjetas (' + datos.filter(function (x) { return grupoDe(x.color); }).length + ' con grupo reconocido)'); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  setTimeout(iniciar, 800);
})();
/* --- switcheroo: siempre --- */
/* MultiSwitcher: cambio rápido de cuenta. En todas las páginas.
   Implementa el contrato #szSw de la hoja (no renombrar IDs/clases).

   Cómo funciona: guarda cuentas en localStorage del navegador, pinta la lista
   y al pulsar una entra con el propio formulario de login del foro (envío
   real, sin fetch: así las cookies y la redirección las gestiona phpBB).

   NOTA DE SEGURIDAD: las claves quedan en el localStorage de ESTE navegador
   en texto plano. Es la misma concesión que hacen todos los switchers; no
   usar en ordenadores compartidos. Para olvidar una cuenta, doble clic en su
   nombre (pide confirmación). */
(function () {
  function btsSw() {
  "use strict";
  if (window.__szSw) return;
  window.__szSw = true;

  var KEY = "szSw_accounts";

  function leer() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function guardar(a) {
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {}
  }

  /* Usuario actual: _userdata lo expone Foroactivo; si no, el saludo. */
  function actual() {
    try {
      if (window._userdata && _userdata.username && _userdata.user_id > 0) return _userdata.username;
    } catch (e) {}
    var w = document.querySelector("#fa_welcome");
    if (w) {
      var t = (w.textContent || "").replace(/^\s*Bienvenid[oa]\/\w+\s*/i, "").trim();
      if (t && !/^(Conectarse|Registrarse)$/i.test(t)) return t;
    }
    return "";
  }

  function inicial(n) {
    return ((n || "?").trim().charAt(0) || "?").toUpperCase();
  }

  function svgIni(n) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><rect width="28" height="28" fill="#1a1a1a"/><text x="14" y="19" font-family="monospace" font-size="14" fill="#9a9a9a" text-anchor="middle">' + inicial(n).replace(/[<>&]/g, "") + "</text></svg>";
    return "data:image/svg+xml," + encodeURIComponent(s);
  }

  /* Salida: clona el enlace de desconexión de la navbar si existe. */
  function enlaceSalida() {
    var a = document.querySelector('a[href*="login"][href*="logout"]');
    return a ? a.getAttribute("href") : "/login";
  }

  function entrar(cuenta) {
    var f = document.createElement("form");
    f.method = "post";
    f.action = "/login";
    f.style.display = "none";
    var campos = {
      username: cuenta.n,
      password: cuenta.p,
      autologin: "1",
      login: "Conectarse",
      redirect: location.pathname + location.search
    };
    for (var k in campos) {
      var i = document.createElement("input");
      i.type = "hidden";
      i.name = k;
      i.value = campos[k];
      f.appendChild(i);
    }
    document.body.appendChild(f);
    f.submit();
  }

  var yo = actual();
  var cuentas = leer();

  var root = document.createElement("div");
  root.id = "szSw";
  root.innerHTML =
    '<button id="szSwBtn" title="Cambiar de cuenta">⇄</button>' +
    '<div id="szSwPanel">' +
    '<div id="szSwHead"><b>Cuentas</b><span class="actions">' +
    '<button type="button" data-act="add" title="Añadir cuenta">+</button>' +
    '<button type="button" data-act="out" title="Desconectarse">×</button>' +
    "</span></div>" +
    '<div id="szSwBody"><ul id="szSwList"></ul>' +
    '<div id="szSwAdd" style="display:none">' +
    '<input id="szSwUser" type="text" placeholder="Usuario" autocomplete="username">' +
    '<input id="szSwPass" type="password" placeholder="Clave" autocomplete="current-password">' +
    '<button type="button" data-act="save">Guardar</button>' +
    "</div></div></div>";
  document.body.appendChild(root);

  var lista = root.querySelector("#szSwList");

  function pintar() {
    lista.innerHTML = "";
    if (!cuentas.length) {
      var vacio = document.createElement("li");
      vacio.innerHTML = '<span class="meta"><span class="sub">Sin cuentas: pulsa +</span></span>';
      lista.appendChild(vacio);
      return;
    }
    cuentas.forEach(function (c, i) {
      var li = document.createElement("li");
      if (c.n === yo) li.className = "szSw-active";
      var img = document.createElement("img");
      img.alt = "";
      img.src = c.a || svgIni(c.n);
      var meta = document.createElement("span");
      meta.className = "meta";
      var nick = document.createElement("span");
      nick.className = "nick";
      nick.textContent = c.n;
      var sub = document.createElement("span");
      sub.className = "sub";
      sub.textContent = c.n === yo ? "· actual (doble clic quita)" : "doble clic quita";
      meta.appendChild(nick);
      meta.appendChild(sub);
      li.appendChild(img);
      li.appendChild(meta);
      li.addEventListener("click", function () {
        if (c.n !== yo) entrar(c);
      });
      li.addEventListener("dblclick", function (ev) {
        ev.stopPropagation();
        if (window.confirm("¿Olvidar la cuenta " + c.n + " en este navegador?")) {
          cuentas.splice(i, 1);
          guardar(cuentas);
          pintar();
        }
      });
      li.title = c.n === yo ? "Cuenta actual" : "Entrar como " + c.n;
      lista.appendChild(li);
    });
  }
  pintar();

  root.querySelector("#szSwBtn").addEventListener("click", function (ev) {
    ev.stopPropagation();
    root.classList.toggle("open");
  });

  root.addEventListener("click", function (ev) {
    var b = ev.target.closest("button[data-act]");
    if (!b) return;
    var act = b.getAttribute("data-act");
    if (act === "add") {
      var f = root.querySelector("#szSwAdd");
      f.style.display = f.style.display === "none" ? "flex" : "none";
    } else if (act === "save") {
      var u = root.querySelector("#szSwUser").value.trim();
      var p = root.querySelector("#szSwPass").value;
      if (!u || !p) return;
      cuentas = cuentas.filter(function (c) { return c.n.toLowerCase() !== u.toLowerCase(); });
      cuentas.push({ n: u, p: p });
      guardar(cuentas);
      pintar();
      root.querySelector("#szSwUser").value = "";
      root.querySelector("#szSwPass").value = "";
      root.querySelector("#szSwAdd").style.display = "none";
    } else if (act === "out") {
      location.href = enlaceSalida();
    }
  });

  document.addEventListener("click", function (ev) {
    if (!root.classList.contains("open")) return;
    if (!root.contains(ev.target)) root.classList.remove("open");
  });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", btsSw); } else { btsSw(); }
})();

/* --- js-carrusel.js --- */
/* Flechas laterales en Búsquedas, Héroes del mes y Más buscados (sin rotación automática) */
(function () {
  var ITEMS = ':scope > .rbusq__it, :scope > .rmes3-card';
  function montar() {
    Array.prototype.forEach.call(document.querySelectorAll('#mural .rbusq, .rmes3'), function (c) {
      if (c.classList.contains('bts-car')) return;
      var it = c.querySelectorAll(ITEMS);
      if (it.length < 2) return;
      c.classList.add('bts-car');
      it[0].classList.add('is-on');
      [['prev', 'left', 'Anterior'], ['next', 'right', 'Siguiente']].forEach(function (d) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'bts-car__btn bts-car__btn--' + d[0];
        b.title = d[2]; b.setAttribute('aria-label', d[2]);
        b.innerHTML = '<i class="fa-solid fa-angle-' + d[1] + '" aria-hidden="true"></i>';
        c.appendChild(b);
      });
    });
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.bts-car__btn');
    if (!b) return;
    ev.preventDefault();
    var it = b.parentNode.querySelectorAll(ITEMS), n = it.length, i = 0;
    for (var k = 0; k < n; k++) if (it[k].classList.contains('is-on')) i = k;
    it[i].classList.remove('is-on');
    it[(i + (b.classList.contains('bts-car__btn--next') ? 1 : n - 1)) % n].classList.add('is-on');
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
  window.addEventListener('load', montar);
  setTimeout(montar, 800);
  setTimeout(montar, 2500);
})();
