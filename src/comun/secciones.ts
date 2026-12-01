// Cómo se reparte un fichero en secciones (una por pantalla en el panel):
// cada objeto o lista de primer nivel es una sección; los campos sueltos van juntos en una sección «General»,
// en el sitio del primero. Si el esquema pide vista previa de Google, al final va «Cómo sale en Google» con los
// campos que usa (también siguen en su sección: es un atajo).
import { esBloque, etiquetaDe, normalizar, type Esquema, type Ruta } from './esquema.ts';

export const GENERAL = '_general';
export const GOOGLE = '_google';

export type Seccion = { id: string; titulo: string; ayuda?: string; claves: string[] };

export function seccionesDe(esquema: Esquema): Seccion[] {
  const raiz = normalizar(esquema);
  const out: Seccion[] = [];
  let general: Seccion | null = null;
  for (const [k, sub] of Object.entries(raiz.properties ?? {})) {
    if (esBloque(sub)) {
      const n = normalizar(sub);
      out.push({ id: k, titulo: etiquetaDe(n, [k]), ayuda: n.ayuda, claves: [k] });
    } else {
      if (!general) out.push((general = { id: GENERAL, titulo: 'General', claves: [] }));
      general.claves.push(k);
    }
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
