// Borrador: los cambios sin publicar, para guardarlos en el navegador y recuperarlos si se cierra la pestaña.
// Solo lleva los ficheros cambiados. Las fotos nuevas no caben (son grandes): al recuperar, esos campos vuelven a
// la foto publicada y el cliente tiene que volver a elegirla.
import { igual, type Datos } from './datos.ts';

export type Borrador = {
  v: 1;
  /** Commit del contenido sobre el que se hicieron los cambios. */
  commit: string;
  /** Cuándo se guardó (ms). */
  guardado: number;
  datos: Record<string, Datos>;
  /** Nombres de fotos nuevas que no se han subido. */
  fotos: string[];
};

/** Un borrador caduca a los 30 días. */
export const CADUCIDAD = 30 * 24 * 3600 * 1000;

/** Borrador con los ficheros cambiados, o null si no hay cambios. */
export function crearBorrador(commit: string, actuales: Record<string, Datos>, originales: Record<string, Datos>, fotos: string[], ahora: number): Borrador | null {
  const datos = Object.fromEntries(Object.entries(actuales).filter(([f, d]) => !igual(d, originales[f])));
  return Object.keys(datos).length ? { v: 1, commit, guardado: ahora, datos, fotos } : null;
}

/** Lee un borrador guardado; null si no vale (formato, caducado). */
export function leerBorrador(texto: string | null, ahora: number): Borrador | null {
  if (!texto) return null;
  try {
    const b = JSON.parse(texto) as Borrador;
    if (b?.v !== 1 || typeof b.datos !== 'object' || ahora - b.guardado > CADUCIDAD) return null;
    return { ...b, fotos: Array.isArray(b.fotos) ? b.fotos : [] };
  } catch {
    return null;
  }
}

/**
 * Lo que se puede recuperar: los ficheros que aún existen y siguen siendo distintos de lo publicado.
 * Donde había una foto nueva (no subida), vuelve el valor publicado.
 */
export function recuperable(b: Borrador, originales: Record<string, Datos>): Record<string, Datos> {
  const fotos = new Set(b.fotos);
  const out: Record<string, Datos> = {};
  for (const [f, d] of Object.entries(b.datos)) {
    if (!(f in originales)) continue;
    const limpio = sinFotos(d, originales[f], fotos) as Datos;
    if (!igual(limpio, originales[f])) out[f] = limpio;
  }
  return out;
}

function sinFotos(v: unknown, original: unknown, fotos: Set<string>): unknown {
  if (typeof v === 'string') return fotos.has(v) ? (typeof original === 'string' ? original : '') : v;
  if (Array.isArray(v)) return v.map((x, i) => sinFotos(x, Array.isArray(original) ? original[i] : undefined, fotos));
  if (v && typeof v === 'object') {
    const o = (original && typeof original === 'object' ? original : {}) as Datos;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sinFotos(x, o[k], fotos)]));
  }
  return v;
}
