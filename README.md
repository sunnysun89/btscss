# Burn The Sky — Outer Card

Piel adaptada de Neon Nights a este foro, con su CSS (`bts/outer-card.css`)
y sus plantillas. Reglas de la autora: **no quitar sus créditos** (el
`.rcredits` de `index_body`) y **no redistribuir los códigos**.

## Instalación (panel, a mano)

Solo el fundador (u1) puede editar plantillas.

1. **Versión phpBB3.** Visualización → Temas → elegir versión phpBB3.
2. **Colores.** Resetear todos los colores del panel para que no choquen.
3. **Imágenes.** Iconos de foro → ninguno. Iconos de tema: `topic_read` en el
   primero, `topic_unread` en el segundo.
4. **CSS.** Desmarcar "optimizar CSS". La hoja vive en GitHub Pages (ver
   `cabecera.html`); no se pega en el panel.
5. **Plantillas** (`skin/plantillas/`, pegar y publicar cada una):
   `overall_header.html`, `index_body.html`, `index_box.html`,
   `viewtopic_body.html`, `privmsgs_body.html`, `profile_view_body.html` (perfil).
6. **Descripciones de foro** (campo Descripción de cada foro en el panel):
   `descripcion-foro-simple.html` (ancho completo) o
   `descripcion-foro-doble.html` (medio ancho). Sustituir texto e imágenes.
7. **Widgets** (Módulos → Widgets del foro): Recent topics (estándar), Banner
   (`widget-mural.html`), Connection (estándar), Weekly most active
   (estándar), Groups opcional (`widget-leyenda-grupos.html`, iconos en
   fontawesome.com), Footer (`widget-pie.html`).
8. **JavaScript** (`skin/js/`, Módulos → Gestión de códigos Javascript):
   `js-banner.js` + `js-botones.js` en todas las páginas; `js-indice.js` solo
   índice; `js-temas.js` solo temas; `js-subforos.js` solo subforos.
   `js-categorias.js` en índice y páginas con subforos (pasa el color del
   grupo del último autor a cada tarjeta de foro como `--user-color`). Si se
   pega `bts.js` (todo en uno) ya va incluido.
9. **Ficha de perfil** (`profile_view_body.html` + `js-perfil.js`, solo la página de perfil; ya va en `bts.js`). Crear en el panel estos campos, con estos nombres: Apodos, Alias, Edad, Orientación, Estado sentimental, Ocupación, Facción, Alianza, Ubicación, Frase, Banner (imagen), Música, Implante 1, Implante 2, Inventario, Medallero. Música: `[u]TÍTULO[/u][b]Artista[/b][i]enlace de YouTube[/i]`. Inventario y Medallero: una imagen por objeto o medalla.
10. **Perfil (mensajes).** Campos personalizados de imagen: `icon` (70x70) y `post cover`
   (800x300). Si se renombran, cambiar `js-temas.js` también.

## Pendiente (la CSS los referencia pero no vienen en las instrucciones)

- **MultiSwitcher** (`#szSw`): falta su script. Guía candidata en el FAQ de
  necromancer ("Cambiar idioma del Switcheroo de Monomer"). No renombrar sus
  IDs/clases.
- **Afiliados reales** en `widget-pie.html` y staff en `widget-mural.html`.

## Ficheros

| Fichero | Qué es |
|---|---|
| `bts/outer-card.css` | La hoja, con `--burnthesky-img-bg/banner` ya apuntando a `bts/img/` |
| `plantillas/overall_header.html` | Header + `<div id="rheader">` |
| `plantillas/index_body.html` | Índice + `#rstatscontainer` |
| `plantillas/index_box.html` | Categorías y foros |
| `plantillas/viewtopic_body.html` | Temas y posts |
| `plantillas/privmsgs_body.html` | Mensajería |
| `plantillas/descripcion-foro-*.html` | Ejemplos ES para el campo Descripción |
| `plantillas/widget-mural.html` | Widget Banner (adaptado) |
| `plantillas/widget-leyenda-grupos.html` | Leyenda con iconos |
| `plantillas/widget-pie.html` | Widget Footer (adaptado) |
| `plantillas/tablilla-guia.html` | Tablilla para reglamento, guías, ambientación y anuncios largos (sección 85 del CSS) |
| `plantillas/tablillas-genericas.html` | Cuatro tablillas para los personajes: perfil tipo Instagram, publicaciones tipo X, móvil con mensajería y móvil con mensajería cifrada estilo GrapheneOS (secciones 87 a 90 del CSS) |
| `plantillas/tablillas-baul.html` | Dos tablillas para el baúl del personaje: índice con imagen 150x150, frase y enlaces, y moodboard con cuadrícula de 150x150 y título, subtítulo y texto al pasar el ratón (secciones 91 y 92 del CSS) |
| `plantillas/tablillas-instagram.html` | Publicación de Instagram, historia y aviso suelto de "me gusta", con vídeo (.mp4/.mov/.webm de catbox o imgur) que se adapta al tamaño del propio vídeo (secciones 93-95 del CSS y `activaVideos` de js-post.js) |
| `js/js-banner.js`, `js-botones.js` | Todas las páginas |
| `js/js-indice.js` | Índice (cadenas en español) |
| `js/js-temas.js`, `js/js-subforos.js` | Temas / subforos |
| `js/js-categorias.js` | Color de grupo en las tarjetas de foro |
| `cabecera.html` | Fuentes + FA + link a la hoja |
