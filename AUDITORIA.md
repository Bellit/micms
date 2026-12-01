# Auditoría de micms (diciembre de 2026)

Revisión completa del código (0.3.0), con dos objetivos:
- separarlo en módulos independientes para que pueda crecer;
- que el panel sea fácil de usar y no obligue a hacer scroll sin fin.

Estado de cada punto: ✔ hecho en la 0.4.0 · ◻ propuesto, pendiente · ? necesita tu decisión.

---

## 1. Fallos encontrados

| # | Fallo | Efecto | Estado |
|---|---|---|---|
| F1 | Cada aviso nuevo («Actualizando la web…», «¡Publicado!») vuelve a pintar el panel entero | Si el cliente escribe mientras espera la publicación (1–2 min), pierde el cursor a media palabra | ✔ los avisos se pintan aparte |
| F2 | Con la pestaña «Instalación» abierta, cada repintado vuelve a lanzar el diagnóstico | Peticiones a GitHub de más y la lista parpadea | ✔ la pestaña solo se comprueba al abrirla o con «Volver a comprobar» |
| F3 | Los `id` de los campos cambian en cada repintado | Tras marcar una casilla, añadir a una lista o cambiar una foto, el foco del teclado se pierde (accesibilidad) | ✔ `id` fijos por campo y el foco vuelve a su sitio |
| F4 | Un error de validación en un elemento de una lista no lleva a ese elemento si está plegado lejos | El cliente no encuentra el campo en rojo | ✔ va a la sección, la página y la tarjeta del error |
| F5 | `versionPublicada()` estaba copiada en dos ficheros | Mantenimiento | ✔ un solo módulo `api.ts` |
| F6 | Un número borrado (campo vacío) dejaba guardado el valor anterior sin avisar | El cliente cree que lo ha quitado | ✔ avisa «escribe un número» |
| F7 | Campos sueltos separados por bloques creaban dos secciones «General» con la misma clave | Al plegar una se plegaba la otra | ✔ una sola sección «General», en el sitio del primero |

## 2. Estructura del código

**Antes (0.3.0):**
- `panel.ts`: 657 líneas en una sola función con todo dentro: estado, carga, pestañas, secciones, todos los tipos de campo, fotos, Google, barra, publicación y espera.
- 200 líneas de CSS dentro de `panel.astro`.
- La API, un `if` por acción.

**Después (0.4.0):**

```
src/
  comun/          lógica pura, sin navegador ni servidor (con pruebas unitarias)
    esquema.ts      leer los esquemas JSON (normalizar, tipos, vacío, fotos)
    datos.ts        leer y escribir en los datos por ruta, comparar cambios
    paginas.ts      paginación (qué elementos van en cada página)
    indice.ts       índice de campos del contenido (buscador y navegación)
    texto.ts        utilidades de texto (marcas de titular, nombres legibles, ids)
    rutas.ts        direcciones con base y barra final
    borrador.ts     qué se guarda del borrador y qué se puede recuperar
  cliente/        panel en el navegador
    panel.ts        arranque: une las piezas (≈200 líneas)
    estado.ts       estado del panel y avisos de cambio (pequeño «store»)
    api.ts          llamadas al servidor (estado, publicar, versión, diagnóstico)
    borrador.ts     guardar los cambios en el navegador y ofrecer recuperarlos
    dom.ts          crear elementos
    vistas/         partes de la pantalla: cabecera, pestañas, buscador, secciones, Google, barra, avisos
    campos/         un componente por tipo de campo: texto, número, sí/no, desplegable, foto, lista,
                    lista de números, grupo, bloque opcional, arrastre (asa ⠿), y campo.ts que elige cuál usar
    fotos.ts        preparar la foto (recorte, tamaño)
    instalacion.ts  pestaña «Instalación»
  servidor/       sin cambios de estructura (ya estaba separado): github, contenido, sesion, diagnostico, entorno
  paginas/        panel.astro (sin CSS dentro), api.ts (tabla de acciones), Base.astro
  estilos/        CSS del panel por partes: base, campos, listas, fotos, navegación, barra, instalación
```

Cada tipo de campo es un módulo con la misma forma, `(contexto, esquema, ruta) → elemento`. Para añadir un tipo nuevo (por ejemplo, fechas), basta con crear un fichero en `campos/` y registrarlo en `campo.ts`.

## 3. Interfaz: propuestas

### Hechas en la 0.4.0 ✔
1. **Una sección cada vez.** Antes, cada pestaña mostraba todas las secciones plegables una debajo de otra (en la Plantilla, «Textos de la web» tiene 13). Ahora:
   - arriba hay un índice numerado de las secciones;
   - se ve una sola sección;
   - abajo, los botones «Anterior» y «Siguiente».
   
   El índice marca con un punto las secciones con cambios sin publicar y con «!» las que tienen errores.
2. **Listas paginadas:** 5 tarjetas por página (10 en las listas de textos cortos), con «Página 2 de 3». Al añadir un elemento, el panel va a la última página y lo deja abierto. Al subir o bajar un elemento entre páginas, la página lo sigue.
3. **Buscador:** «¿Qué quieres cambiar?». Busca por el nombre del campo y por el texto que tiene ahora (por ejemplo, «teléfono» o «vacaciones»). Muestra 6 resultados por página y, al elegir uno, lleva a la pestaña, la sección, la página y el campo, y pone ahí el cursor. Es la forma más rápida para un cliente que no sabe dónde está cada cosa.
4. **Cambios visibles:** un punto en las pestañas y en las secciones que tienen cambios sin publicar.
5. **Pestañas con teclado:** flechas izquierda y derecha, Inicio y Fin (patrón WAI-ARIA).
6. **Avisos sin saltos:** los avisos de publicación se actualizan en su sitio, sin mover la página.
7. **Índice en columna:** en pantallas anchas, el índice de secciones es una columna a la izquierda y el formulario va a la derecha. En el móvil es un desplegable.
8. **«Cómo sale en Google»** es una sección propia, con la vista previa y los campos que usa (título, descripción…). Ya no ocupa la pantalla antes del formulario.
9. **Borrador en el navegador:** los cambios sin publicar se guardan en el navegador (`localStorage`) mientras se escribe. Si se cierra la pestaña sin querer, al volver el panel ofrece «Recuperar» o «Descartar». Guarda solo los campos cambiados y, al recuperar, los aplica sobre lo publicado en ese momento (0.4.2: en la 0.4.0 guardaba el fichero entero y podía pisar lo publicado entretanto). Las fotos nuevas no se guardan (son grandes): hay que volver a elegirlas.
10. **Ordenar arrastrando** las tarjetas y filas de las listas por su asa (⠿), además de las flechas ↑ ↓, que siguen siendo la forma accesible con teclado.

### Propuestas para más adelante ◻
11. **Vista previa real** antes de publicar (fase 2 del PLAN): rama `borrador` y la URL de prueba de Cloudflare.
12. **Historial:** las últimas publicaciones con «Volver a esta versión».
13. **Clic para editar** desde la web (fase 2): al hacer clic en un texto, abre su campo en el panel.
14. **Avisar antes de que caduque la sesión** (12 h) si hay cambios sin publicar.

## 4. Seguridad (repaso)

- Login, cookie, origen de los formularios, rutas de fotos y tamaños: bien (lo prueban las 36 comprobaciones de `ejemplo/`).
- ◻ El login propio frena a 1 s por intento, pero no bloquea tras muchos fallos. Para bloquear haría falta guardar los intentos (KV o D1 en Cloudflare). Con una clave de 12 caracteres o más es suficiente; si se quiere más, Cloudflare Access delante de `/admin`.
- ◻ La API no tiene límite de peticiones por sesión. No es urgente: hace falta sesión.

## 5. Decisiones (respondidas el 2026-12-01)

1. **Tamaño de página:** se queda en 5 tarjetas por lista y 10 filas en las listas simples.
2. **Vista previa de Google:** pasa a su propia sección «Cómo sale en Google», junto a los campos que usa. ✔
3. **Más propuestas:** entran en la 0.4.0 el borrador en el navegador ✔ y ordenar arrastrando ✔ (puntos 9 y 10 del apartado 3). Vista previa real, historial, clic para editar y el aviso de sesión quedan para más adelante.
4. **Índice de secciones:** en pantallas anchas, columna a la izquierda; en el móvil, desplegable. ✔
5. **Versiones:** todo va en la 0.4.0. Después se actualiza la Plantilla a esa versión.

## 6. Cómo se ha comprobado

- 19 pruebas unitarias de la lógica pura (`npm test`) y 36 comprobaciones de extremo a extremo en `ejemplo/`.
- La Plantilla con esta versión enlazada: 89 pruebas y `astro check` sin errores.
- En el navegador, en ordenador y en móvil (375 px):
  - secciones e índice (columna a la izquierda en el ordenador, desplegable en el móvil);
  - sección «Cómo sale en Google» con su vista previa y sus campos;
  - borrador: se guarda al escribir, al volver ofrece recuperarlo y se borra al deshacer;
  - ordenar arrastrando una pregunta frecuente a otra posición;
  - lista paginada, y al mover un elemento la página y el foco lo siguen;
  - buscador, que lleva al campo y le pone el cursor;
  - puntos de cambios sin publicar;
  - barra fija y sin desbordamiento horizontal.
