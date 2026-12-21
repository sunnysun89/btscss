# Despliegue

- La hoja (`bts/outer-card.css`) y `js/js-post.js` se sirven desde GitHub Pages
  (sunnysun89.github.io/btscss). Cada cambio de CSS sube el número `?v=N` de
  `outer-card.css` en `cabecera.html` y en `plantillas/overall_header.html`
  (y el «Ahora es N» de `cabecera.html`); hay que volver a pegar esos dos en el panel.
- `js/bts.js` es el paquete todo-en-uno que se pega en el gestor de JavaScript. Es la
  fuente única; los `js/js-*.js` sueltos son copias de cada bloque (ojo: `js-indice.js`
  y `js-banner.js` viven dentro del arranque de `bts.js` y la copia suelta puede ir atrás).
- Tras cambiar JS, volver a pegar `bts.js` en el panel.
