# Web de Ricardo Ricks

Web estática (HTML, CSS y JavaScript, sin instalar nada). Se publica gratis en Netlify.

## Archivos

- `index.html`: textos de todas las secciones (inicio, bio, catálogo, sello, estudio, prensa, contacto).
- `estilos.css`: colores y diseño. Los colores principales están arriba del todo (`--red`, `--bg`...).
- `app.js`: carga el catálogo, el buscador y el formulario.
- `catalogo.csv`: **el catálogo de canciones**.

## Cómo añadir una canción

1. Abre `catalogo.csv` (en GitHub pulsa el lápiz, o ábrelo con Excel o Google Sheets).
2. Añade una fila con estas columnas:
   - `titulo`: nombre del tema
   - `artista`: artista o artistas (si lleva comas, ponlo entre comillas: `"SilverEsc, El Chulo y Makano"`)
   - `anio`: año (puede quedar vacío)
   - `rol`: Producción, Composición, Artista, Mezcla, Sello...
   - `sello`: sello del lanzamiento
   - `enlace`: enlace a Spotify, YouTube o Apple Music (puede quedar vacío)
   - `destacado`: escribe `si` para que salga en las tarjetas grandes (máximo 8)
   - `tipo`: `Single`, `Álbum`, `EP` o `Proyecto`. Los álbumes y EPs salen arriba como discos que se abren
   - `lanzamiento`: nombre del álbum o EP al que pertenece el tema (igual en todas sus filas)
   - `pista`: número del tema dentro del álbum o EP
   - `temas`: solo para un EP o álbum sin tracklist todavía, cuántos temas tiene
   - `estado`: escribe `retirado` si el tema ya no está en las tiendas (se muestra sin enlace)
   - Si un tema no tiene `spotify` ni `enlace`, el botón ↗ lo busca en Spotify
3. Guarda. Si lo editas en Excel, guárdalo como **CSV UTF-8**.
4. Al guardar en GitHub, Netlify publica el cambio solo en un minuto.

## Formulario de contacto

Usa Netlify Forms: los mensajes llegan al panel de Netlify (Forms) y puedes activar avisos por email allí.

## Pendiente

- Fotos (portada, retrato y estudio), logo y colores definitivos.
- Email profesional de contacto.

## Publicación de prueba

La versión de prueba se publica con GitHub Pages desde la rama `main` (carpeta raíz):
https://ricardoka23.github.io/ricardoricks-web/

En esa versión Spotify suena dentro de la página. El formulario de contacto se activa en la web definitiva (Netlify o dominio propio).
