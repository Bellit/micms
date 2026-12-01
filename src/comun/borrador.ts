// Borrador: los cambios sin publicar, para guardarlos en el navegador y recuperarlos si se cierra la pestaña.
// Guarda solo los campos cambiados (no el fichero entero): al recuperarlo se aplican sobre el contenido publicado de
// ese momento, así no se pisa lo que se haya publicado entretanto en otros campos.
// Las fotos nuevas no caben (son grandes): al recuperar, esos campos se quedan con la foto publicada.
import { aplicarCambios, cambiosEntre, type CambioCampo } from './cambios.ts';
import { igual, type Datos } from './datos.ts';
import type { Ruta } from './esquema.ts';

export type Borrador = {
  v: 2;
  /** Commit del contenido sobre el que se hicieron los cambios. */
  commit: string;
  /** Cuándo se guardó (ms). */
  guardado: number;
  cambios: Record<string, CambioCampo[]>;
  /** Nombres de fotos nuevas que no se han subido. */
  fotos: string[];
};

/** Un borrador caduca a los 30 días. */
export const CADUCIDAD = 30 * 24 * 3600 * 1000;

/** Borrador con los campos cambiados, o null si no hay cambios. */
export function crearBorrador(commit: string, actuales: Record<string, Datos>, originales: Record<string, Datos>, fotos: string[], ahora: number): Borrador | null {
  const cambios = Object.fromEntries(
    Object.entries(actuales)
      .map(([f, d]) => [f, cambiosEntre(originales[f], d)] as const)
      .filter(([, c]) => c.length),
  );
  return Object.keys(cambios).length ? { v: 2, commit, guardado: ahora, cambios, fotos } : null;
}

/** Lee un borrador guardado; null si no vale (formato, versión antigua, caducado). */
export function leerBorrador(texto: string | null, ahora: number): Borrador | null {
  if (!texto) return null;
  try {
    const b = JSON.parse(texto) as Borrador;
    if (b?.v !== 2 || typeof b.cambios !== 'object' || ahora - b.guardado > CADUCIDAD) return null;
    return { ...b, fotos: Array.isArray(b.fotos) ? b.fotos : [] };
  } catch {
    return null;
  }
}

/**
 * Lo que se puede recuperar sobre el contenido publicado ahora: los ficheros que aún existen y en los que el
 * borrador cambia algo. `choques`: campos que también se han cambiado en lo publicado (gana el borrador).
 */
export function recuperable(b: Borrador, publicados: Record<string, Datos>): { datos: Record<string, Datos>; choques: { fichero: string; ruta: Ruta }[] } {
  const fotos = new Set(b.fotos);
  const datos: Record<string, Datos> = {};
  const choques: { fichero: string; ruta: Ruta }[] = [];
  for (const [f, cambios] of Object.entries(b.cambios)) {
    if (!(f in publicados)) continue;
    const limpios = cambios.map((c) => ({ ...c, despues: sinFotos(c.despues, c.antes, fotos) }));
    const r = aplicarCambios(publicados[f], limpios);
    if (igual(r.datos, publicados[f])) continue;
    datos[f] = r.datos;
    choques.push(...r.choques.map((ruta) => ({ fichero: f, ruta })));
  }
  return { datos, choques };
}

/** Donde había una foto nueva (no subida), el valor de partida. */
function sinFotos(v: unknown, antes: unknown, fotos: Set<string>): unknown {
  if (typeof v === 'string') return fotos.has(v) ? (typeof antes === 'string' ? antes : '') : v;
  if (Array.isArray(v)) return v.map((x, i) => sinFotos(x, Array.isArray(antes) ? antes[i] : undefined, fotos));
  if (v && typeof v === 'object') {
    const o = (antes && typeof antes === 'object' ? antes : {}) as Datos;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sinFotos(x, o[k], fotos)]));
  }
  return v;
}
