// Cambios campo a campo entre dos versiones de un fichero, y aplicarlos sobre otra versión.
// Así, si mientras el cliente edita se publica otra cosa (tú desde GitHub, otra pestaña…), se pueden traer los
// cambios publicados y conservar los suyos sin pisar nada que no haya tocado.
import { igual, obtener, poner, type Datos } from './datos.ts';
import type { Ruta } from './esquema.ts';

/** Un campo cambiado: valor de partida y valor nuevo. Las listas cuentan como un solo campo (se cambian enteras). */
export type CambioCampo = { ruta: Ruta; antes: unknown; despues: unknown };

const esObjeto = (v: unknown): v is Datos => !!v && typeof v === 'object' && !Array.isArray(v);

/** Campos que cambian de `a` a `b`, lo más dentro posible (listas enteras). */
export function cambiosEntre(a: unknown, b: unknown, ruta: Ruta = []): CambioCampo[] {
  if (esObjeto(a) && esObjeto(b)) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => cambiosEntre(a[k], b[k], [...ruta, k]));
  }
  return igual(a, b) ? [] : [{ ruta, antes: a, despues: b }];
}

/**
 * Aplica los cambios sobre `datos` (una copia). `choques`: campos que también habían cambiado en `datos` (los dos
 * tocaron lo mismo): gana el cambio que se aplica. Si el bloque que lo contenía ya no existe, el cambio no se aplica
 * y también cuenta como choque.
 */
export function aplicarCambios(datos: Datos, cambios: CambioCampo[]): { datos: Datos; choques: Ruta[] } {
  const out = structuredClone(datos);
  const choques: Ruta[] = [];
  for (const c of cambios) {
    if (!c.ruta.length) continue;
    const padre = obtener(out, c.ruta.slice(0, -1));
    if (!esObjeto(padre)) {
      choques.push(c.ruta);
      continue;
    }
    const actual = obtener(out, c.ruta);
    if (!igual(actual, c.antes) && !igual(actual, c.despues)) choques.push(c.ruta);
    poner(out, c.ruta, structuredClone(c.despues));
  }
  return { datos: out, choques };
}
