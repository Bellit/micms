// Cómo se reparte un fichero en secciones (una por pantalla en el panel):
// cada objeto o lista de primer nivel es una sección; los campos sueltos van juntos en una sección «General»,
// en el sitio del primero. Si el esquema pide vista previa de Google, al final va «Cómo sale en Google» con los
// campos que usa (también siguen en su sección: es un atajo).
// Si la página deja mover secciones (campo `ordenSecciones` de micms/web), van en el orden de la página y delante
// hay una más, «Orden y visibilidad».
import { repartirSecciones, type ModoSeccion, type SeccionesGuardadas } from '../../web.mjs';
import type { Datos } from './datos.ts';
import { esBloque, etiquetaDe, normalizar, type Esquema, type Ruta } from './esquema.ts';

export const GENERAL = '_general';
export const GOOGLE = '_google';
export const ORDEN = '_orden';

export type Seccion = { id: string; titulo: string; ayuda?: string; claves: string[]; oculta?: boolean };

/** Campo que guarda el orden de las secciones y cómo se puede mover cada una; null si la página no lo permite. */
export function ajustesSecciones(esquema: Esquema) {
  const props = Object.entries(normalizar(esquema).properties ?? {});
  const campo = props.find(([, e]) => normalizar(e).tipo === 'secciones')?.[0];
  if (!campo) return null;
  const modos: Record<string, ModoSeccion> = {};
  for (const [k, e] of props) {
    const modo = normalizar(e).seccion;
    if (modo) modos[k] = modo;
  }
  return { campo, modos };
}

/** Orden de la página y secciones ocultas con los datos actuales. */
export function reparto(esquema: Esquema, datos: Datos | undefined) {
  const a = ajustesSecciones(esquema);
  return a && { ...a, ...repartirSecciones(a.modos, datos?.[a.campo] as SeccionesGuardadas | undefined) };
}

export function seccionesDe(esquema: Esquema, datos?: Datos): Seccion[] {
  const raiz = normalizar(esquema);
  const out: Seccion[] = [];
  let general: Seccion | null = null;
  const r = reparto(esquema, datos);
  for (const [k, sub] of Object.entries(raiz.properties ?? {})) {
    if (k === r?.campo) continue;
    if (esBloque(sub)) {
      const n = normalizar(sub);
      out.push({ id: k, titulo: etiquetaDe(n, [k]), ayuda: n.ayuda, claves: [k] });
    } else {
      if (!general) out.push((general = { id: GENERAL, titulo: 'General', claves: [] }));
      general.claves.push(k);
    }
  }
  if (r) {
    // Las secciones de la página ocupan los mismos huecos, pero en su orden actual.
    const porId = new Map(out.map((s) => [s.id, s]));
    const cola = r.orden.filter((k) => porId.has(k));
    out.forEach((s, i) => {
      if (s.id in r.modos) out[i] = { ...porId.get(cola.shift()!)! };
    });
    for (const s of out) s.oculta = r.ocultas.includes(s.id);
    out.unshift({ id: ORDEN, titulo: 'Orden y visibilidad', ayuda: 'Cambia el orden de las secciones de la página y oculta las que no quieras enseñar. No se borra nada.', claves: [r.campo] });
  }
  if (raiz.google) {
    const usados = Object.values(raiz.google).flatMap((t) => [...String(t ?? '').matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
    const claves = [...new Set(usados)].filter((k) => raiz.properties?.[k]);
    out.push({ id: GOOGLE, titulo: 'Cómo sale en Google', ayuda: 'El título y la descripción que enseña Google en sus resultados.', claves });
  }
  return out;
}

/** Sección a la que pertenece una ruta del fichero (la suya, no el atajo de Google). */
export function seccionDe(secciones: Seccion[], ruta: Ruta) {
  return secciones.find((s) => s.id !== GOOGLE && s.claves.includes(String(ruta[0])))?.id;
}
