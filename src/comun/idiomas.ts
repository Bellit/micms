// Textos por idioma (los declara la web con `traducible` de micms/web). Un texto traducible se guarda como texto normal
// (idioma principal) o como objeto { es: 'Hola', ca: 'Hola' }. El primer idioma de la lista es el principal.
import { igual } from './datos.ts';
import { normalizar, tipoDe, type Esquema, type Ruta } from './esquema.ts';

/** Texto guardado en un idioma; '' si no hay. */
export function textoEn(v: unknown, idiomas: string[] | undefined, idioma: string): string {
  if (v && typeof v === 'object' && idiomas) return String((v as Record<string, unknown>)[idioma] ?? '');
  return idiomas && idioma !== idiomas[0] ? '' : String(v ?? '');
}

/** Lo que enseña la web en ese idioma: la traducción o, si falta, el texto del principal. */
export const textoVisible = (v: unknown, idiomas: string[], idioma: string) =>
  v && typeof v === 'object' ? textoEn(v, idiomas, idioma) || textoEn(v, idiomas, idiomas[0]) : String(v ?? '');

/**
 * Valor nuevo al escribir un texto en un idioma. No pasa a objeto hasta que hay una traducción, y si se borra vuelve a
 * ser como el original (así, escribir y borrar no cuenta como cambio).
 */
export function conTexto(v: unknown, idiomas: string[], idioma: string, texto: string, original?: unknown): unknown {
  const esObjeto = v && typeof v === 'object';
  const principal = idiomas[0];
  if (!esObjeto && idioma === principal) return texto;
  const antes = esObjeto ? (v as Record<string, string>) : { [principal]: String(v ?? '') };
  const nuevo = { ...antes, [idioma]: texto };
  const limpio = Object.fromEntries(idiomas.filter((i) => i === principal || nuevo[i]).map((i) => [i, nuevo[i] ?? '']));
  if (original && typeof original === 'object' && idiomas.every((i) => (limpio[i] ?? '') === textoEn(original, idiomas, i))) return structuredClone(original);
  const soloPrincipal = igual(Object.keys(limpio), [principal]);
  return soloPrincipal && typeof original === 'string' ? limpio[principal] : limpio;
}

/** Recorre los textos traducibles con contenido (no entra en bloques desactivados ni en campos ocultos). */
export function recorrerTextos(e: Esquema, valor: unknown, visita: (valor: unknown, idiomas: string[], ruta: Ruta) => void, ruta: Ruta = []) {
  const n = normalizar(e);
  if (valor === null || valor === undefined) return;
  if (n.traducible) return visita(valor, n.traducible, ruta);
  const t = tipoDe(n);
  if (t === 'object' && n.properties && typeof valor === 'object') {
    const v = valor as Record<string, unknown>;
    for (const [k, sub] of Object.entries(n.properties)) {
      const oculto = normalizar(sub).ocultarSi;
      if (!(oculto && v[oculto])) recorrerTextos(sub, v[k], visita, [...ruta, k]);
    }
  } else if (t === 'array' && n.items && Array.isArray(valor)) valor.forEach((v, i) => recorrerTextos(n.items!, v, visita, [...ruta, i]));
}

/** Rutas de los textos que están en el idioma principal y no en `idioma`. */
export function sinTraducir(e: Esquema, datos: unknown, idioma: string): Ruta[] {
  const out: Ruta[] = [];
  recorrerTextos(e, datos, (v, idiomas, ruta) => {
    if (idiomas.includes(idioma) && textoEn(v, idiomas, idiomas[0]).trim() && !textoEn(v, idiomas, idioma).trim()) out.push(ruta);
  });
  return out;
}

/** Idiomas que usa un esquema ([] si no tiene textos traducibles). Se miran los campos, no los datos. */
export function idiomasDe(e: Esquema): string[] {
  const n = normalizar(e);
  if (n.traducible) return n.traducible;
  const hijos = [...Object.values(n.properties ?? {}), ...(n.items ? [n.items] : [])];
  for (const h of hijos) {
    const i = idiomasDe(h);
    if (i.length) return i;
  }
  return [];
}

/** «ca» → «catalán». */
export function nombreIdioma(i: string) {
  if (i === 'es') return 'castellano';
  try {
    return new Intl.DisplayNames(['es'], { type: 'language' }).of(i) ?? i;
  } catch {
    return i;
  }
}
