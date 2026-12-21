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
