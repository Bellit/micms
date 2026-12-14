// micms/web: lo que usa la web (esquemas y páginas), sin nada del panel.
//   En src/contenido/esquemas.ts:  traducible(z, IDIOMAS) · ordenSecciones(z)
//   En las páginas:                seccionesVisibles(Esquema, datos) · traducir(datos, idioma, IDIOMAS)
// Es JavaScript a propósito: Node no ejecuta TypeScript dentro de node_modules. Tipos en web.d.mts.

/**
 * Textos por idioma. `const t = traducible(z, ['es', 'ca'])` y después `titulo: t(z.string().max(60).meta({…}))`.
 * El primer idioma es el principal. El valor puede ser un texto (vale para el principal) o un objeto por idioma:
 * { es: 'Hola', ca: 'Hola' }. Los demás idiomas pueden faltar: la web enseña el principal.
 * Con un solo idioma no cambia nada: el campo es un texto normal.
 */
export function traducible(z, idiomas) {
  const [principal, ...otros] = idiomas;
  if (!principal) throw new Error('micms: traducible(z, idiomas) necesita al menos un idioma');
  return (texto) => {
    if (!otros.length) return texto;
    const porIdioma = z.object({
      [principal]: texto,
      ...Object.fromEntries(otros.map((i) => [i, texto.or(z.literal('')).optional()])),
    });
    return z.union([texto, porIdioma]).meta({ ...texto.meta(), traducible: [...idiomas] });
  };
}

/**
 * Campo que guarda el orden de las secciones de una página y cuáles están ocultas. Las secciones son los bloques del
 * mismo esquema con `.meta({ seccion: … })`:
 *   'libre'        se puede mover y ocultar
 *   'obligatoria'  se puede mover, pero no ocultar
 *   'fija'         ni una cosa ni la otra: siempre en su sitio
 */
export const ordenSecciones = (z) =>
  z
    .object({
      orden: z.array(z.string().max(60)).max(60).default([]).meta({ etiqueta: 'Orden de las secciones' }),
      ocultas: z.array(z.string().max(60)).max(60).default([]).meta({ etiqueta: 'Secciones ocultas' }),
    })
    .default({ orden: [], ocultas: [] })
    .meta({ etiqueta: 'Orden y visibilidad', tipo: 'secciones' });

/**
 * Orden final y secciones ocultas. `modos`: { clave: 'fija' | 'obligatoria' | 'libre' } en el orden del esquema.
 * Aguanta contenido antiguo: lo que ya no existe se ignora, y una sección nueva del diseño sale donde dice el esquema.
 */
export function repartirSecciones(modos, guardado) {
  const todas = Object.keys(modos);
  const movibles = todas.filter((k) => modos[k] !== 'fija');
  const orden = [...new Set(guardado?.orden ?? [])].filter((k) => movibles.includes(k));
  movibles.forEach((k, i) => {
    if (!orden.includes(k)) orden.splice(i ? orden.indexOf(movibles[i - 1]) + 1 : 0, 0, k);
  });
  const cola = orden.slice();
  return {
    /** Todas las secciones, en el orden de la página. */
    orden: todas.map((k) => (modos[k] === 'fija' ? k : cola.shift())),
    /** Solo las que se pueden mover, en su orden. */
    movibles: orden,
    ocultas: todas.filter((k) => modos[k] === 'libre' && (guardado?.ocultas ?? []).includes(k)),
  };
}

/** Claves de las secciones que hay que pintar, en orden. Salta las ocultas y las desactivadas (null). */
export function seccionesVisibles(esquema, datos) {
  const modos = {};
  let campo;
  for (const [k, e] of Object.entries(esquema.shape)) {
    const m = e.meta?.() ?? {};
    if (m.tipo === 'secciones') campo = k;
    else if (m.seccion) modos[k] = m.seccion;
  }
  const { orden, ocultas } = repartirSecciones(modos, campo && datos[campo]);
  return orden.filter((k) => !ocultas.includes(k) && datos[k] !== null && datos[k] !== undefined);
}

/** ¿Es un texto por idioma? Objeto con el idioma principal y solo claves de idioma, todas con texto. */
const esPorIdioma = (v, idiomas) => {
  const claves = Object.keys(v);
  return claves.includes(idiomas[0]) && claves.every((k) => idiomas.includes(k) && (typeof v[k] === 'string' || v[k] === undefined));
};

/** Copia de los datos con cada texto en el idioma pedido. Si falta la traducción, el del idioma principal. */
export function traducir(datos, idioma, idiomas) {
  if (Array.isArray(datos)) return datos.map((x) => traducir(x, idioma, idiomas));
  if (!datos || typeof datos !== 'object') return datos;
  if (esPorIdioma(datos, idiomas)) return datos[idioma] || datos[idiomas[0]];
  return Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, traducir(v, idioma, idiomas)]));
}
