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
