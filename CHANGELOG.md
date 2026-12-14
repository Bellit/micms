# Cambios

Cada web instala una versión fija (`github:Bellit/micms#vX.Y.Z`). Al subir de versión, mira los apartados **«Al actualizar»**.

## 0.5.0 · Secciones que se mueven y textos por idioma

Primera fase del CMS básico (PLAN.md, sección 0). Todo es opcional: una web que no lo use sigue igual.

- **Orden y visibilidad de las secciones.** El cliente las mueve (flechas o arrastrando) y las oculta. La web decide cuáles son fijas.
- **Textos por idioma.** Un selector arriba cambia el idioma que se escribe. Al traducir se ve el texto original, y el panel cuenta lo que falta y lleva hasta ello. Mientras falte una traducción, la web enseña el idioma principal.
- **`micms/web`**, para la web: `traducible`, `ordenSecciones`, `seccionesVisibles` y `traducir`. Cómo se usa: COMPATIBILIDAD.md, apartado 2.1.
- El buscador encuentra los textos en cualquier idioma.
- Mensajes de error más claros: «Demasiado largo: máximo 40 caracteres» o «No puede quedar vacío», también en campos que admiten varias formas (antes, «Entrada inválida»).

**Al actualizar:** nada que cambiar.

## 0.4.3 · Los avisos, junto a «Publicar»

Al repetir la prueba de conflicto en la web real, los dos cambios se conservaron, pero el aviso no se vio: salía arriba del todo y el cliente publica desde más abajo.

- **Los avisos salen en la barra fija**, encima de «Publicar»: conflicto, «Actualizando la web…», «¡Publicado!» y errores. Se ven desde cualquier punto de la página y se pueden cerrar.
- Al publicar, la página ya no salta hasta el último campo que tuvo el foco.

**Al actualizar:** nada.

## 0.4.2 · Conflictos sin perder nada

Encontrado en la prueba real (fase 2): con el panel abierto se cambió la entradilla desde GitHub. Al publicar salió el aviso de conflicto, pero al recargar y recuperar el borrador, el panel publicó el fichero entero tal como estaba y deshizo el cambio de GitHub.

- **El borrador guarda solo los campos cambiados**, no el fichero entero. Al recuperarlo, los aplica sobre lo publicado en ese momento. Si el mismo campo se cambió en los dos sitios, gana el borrador y el aviso dice cuál es.
- **Conflicto al publicar:** ya no hay que recargar. El panel trae lo publicado, vuelve a aplicar los cambios del cliente encima y le pide revisar y volver a publicar. Avisa de los campos que se tocaron en los dos sitios.
- Los borradores guardados con la 0.4.0 o la 0.4.1 se descartan (formato antiguo).
- 23 pruebas unitarias, incluida la del caso real.

**Al actualizar:** nada.

## 0.4.1 · Commit de version.json en Cloudflare Workers Builds

- En la primera prueba real con Cloudflare Workers Builds, `_micms/version.json` salía con `"commit": "main"` (el nombre de la rama) en vez del commit. El panel no podía saber cuándo un cambio ya estaba en línea y se quedaba en «Actualizando la web…».
- Ahora solo vale un identificador de commit de verdad (40 caracteres). Si ninguna variable lo trae y se compila en integración continua, se pregunta a git.
- El registro de la compilación dice de dónde ha salido el commit.

**Al actualizar:** nada.

## 0.4.0 · Panel por componentes, paginado y con buscador

Auditoría completa: [AUDITORIA.md](AUDITORIA.md).

**Interfaz**
- **Una sección cada vez**, con un índice numerado y «Anterior / Siguiente». Ya no hay una página larguísima. En pantallas anchas el índice es una columna a la izquierda; en las estrechas, un desplegable.
- **«Cómo sale en Google»** es una sección propia con la vista previa y los campos que usa. Antes ocupaba la parte de arriba (casi una pantalla en el móvil).
- **Borrador en el navegador:** los cambios sin publicar se guardan en `localStorage`; al volver a abrir el panel, ofrece recuperarlos. Avisa si mientras tanto se ha publicado otra versión. Caduca a los 30 días.
- **Ordenar arrastrando** las tarjetas y filas de las listas (ratón o dedo), además de las flechas.
- **Listas paginadas:** 5 tarjetas o 10 filas por página. Al añadir, el panel va a la última página. Al mover un elemento entre páginas, la página lo sigue.
- **Buscador «¿Qué quieres cambiar?»:** busca por nombre o por texto actual, con los resultados paginados, y lleva al campo.
- Un punto en las pestañas y en las secciones con cambios sin publicar.
- Las pestañas se manejan con las flechas del teclado.
- Antes de quitar un elemento con contenido, pide confirmación.

**Fallos corregidos**
- Los avisos de publicación repintaban todo el panel y, si el cliente estaba escribiendo, perdía el cursor.
- La pestaña «Instalación» repetía el diagnóstico en cada repintado.
- El foco del teclado se perdía al marcar casillas, mover elementos o cambiar fotos. Ahora los `id` son estables.
- Un error al publicar no llevaba al campo si estaba en otra página de una lista o en una tarjeta cerrada.
- Un número borrado se quedaba con el valor anterior sin avisar.
- Si había campos sueltos separados por bloques, salían dos secciones «General».

**Código**
- `panel.ts` (657 líneas) se ha separado en `estado`, `api`, `navegacion`, `publicacion`, `borrador`, `campos/*` y `vistas/*`.
- Lógica pura en `src/comun/`, con 19 pruebas unitarias.
- El CSS sale de `panel.astro` a `src/estilos/`.
- La API es ahora una tabla de acciones.

**Al actualizar:** nada.

## 0.3.0 · Pestaña «Instalación»

- Nueva pestaña **«Instalación»** en el panel. Comprueba en el momento:
  - los secretos, sin mostrar su valor;
  - la conexión con GitHub, la rama y la caducidad del token (avisa 30 días antes);
  - que cada JSON esté en el repositorio y cumpla su esquema;
  - que no falten fotos;
  - que la web publicada sea la del último commit.
  
  Si algo falla, dice cómo arreglarlo. También muestra la configuración, los requisitos y el prompt para adaptar otra web, con un botón para copiarlo. El prompt se lee de PROMPT-ADAPTAR.md, así que no hay dos copias.
- Si el contenido no carga, el aviso tiene un botón «Comprobar la instalación».
- API: `GET <ruta>/api/diagnostico`. Funciona aunque falte la configuración de GitHub y exige sesión.
- El paquete incluye README, COMPATIBILIDAD, PROMPT-ADAPTAR y CHANGELOG.
- `ejemplo/`: 36 comprobaciones.

**Al actualizar:** nada.

## 0.2.0 · Para cualquier web Astro

Auditoría de lo que ataba micms a la Plantilla Landing Reservas y a Cloudflare.

- **Cualquier adaptador:** los secretos se leen con `astro:env/server` (antes, solo `cloudflare:workers`). Probado con `@astrojs/node` y con `@astrojs/cloudflare`.
- **Login propio** (`acceso: 'propio'`, por defecto): clave en el secreto `MICMS_CLAVE`, cookie firmada `HttpOnly` y `SameSite=Strict` solo para el gestor, 1 s de espera por intento fallido y botón «Salir». La API responde 401 sin sesión. Con `acceso: 'web'`, como antes: protege el login de la web.
- **Página propia** si la web no tiene panel: `layout` ya no es obligatorio.
- **`base` y `trailingSlash`:** el panel, la API, las fotos, `version.json` y el enlace a la web respetan la subcarpeta y la barra final.
- **Errores claros al compilar:** sin adaptador; `esquemas.ts` sin `export const ESQUEMAS`; esquemas que no son de Zod 4; nombres de fichero que no son `.json`; aviso si se importa `zod` en vez de `astro/zod`; opciones `acceso` y `ruta` no válidas.
- `version.json` también con Netlify (`COMMIT_REF`) y Vercel (`VERCEL_GIT_COMMIT_SHA`).
- `z.enum` se edita con un desplegable; `.meta({ opciones })` pone nombres legibles.
- Panel y API con `X-Robots-Tag: noindex` y sin caché.
- [COMPATIBILIDAD.md](COMPATIBILIDAD.md): requisitos exactos. [PROMPT-ADAPTAR.md](PROMPT-ADAPTAR.md): prompt para que una IA adapte una web.
- [`ejemplo/`](ejemplo/): web mínima compatible y prueba de extremo a extremo (27 comprobaciones).

**Al actualizar:**
- Webs con su propio login en el panel (la Plantilla): añade `acceso: 'web'` → `micms({ acceso: 'web', layout: 'src/layouts/Admin.astro' })`. Sin esto, micms pediría además su propia clave.
- Webs sin login: guarda el secreto `MICMS_CLAVE` (mínimo 12 caracteres).

## 0.1.0 · Primera versión

Panel generado a partir de los esquemas, publicación en un commit con la API de GitHub, fotos con recorte, vista previa de Google y `version.json`. Solo para la Plantilla Landing Reservas en Cloudflare.
