// Traer lo publicado y mantener los cambios del cliente encima, campo a campo.
// Se usa cuando al publicar resulta que alguien ha publicado antes (conflicto): en vez de pedir que recargue y
// pierda lo suyo, se trae la versión nueva y se le vuelven a aplicar sus cambios.
import { aplicarCambios, cambiosEntre } from '../comun/cambios.ts';
import type { Ruta } from '../comun/esquema.ts';
import { cargarContenido, nombreDe, type Contenido, type Panel } from './estado.ts';

export type Choque = { fichero: string; ruta: Ruta };

/** Carga `E` (lo publicado ahora) y aplica encima los cambios sin publicar. Devuelve los campos que tocaron los dos. */
export function traerYMantener(p: Panel, E: Contenido): Choque[] {
  const cambios = Object.keys(p.E.ficheros).map((f) => [f, cambiosEntre(p.original[f], p.E.ficheros[f].datos)] as const);
  // Las fotos preparadas y las descripciones por revisar siguen valiendo.
  const subidas = new Map(p.subidas);
  cargarContenido(p, E);
  subidas.forEach((v, k) => p.subidas.set(k, v));
  const choques: Choque[] = [];
  for (const [f, c] of cambios) {
    if (!c.length || !p.E.ficheros[f]) continue;
    const r = aplicarCambios(p.E.ficheros[f].datos, c);
    p.E.ficheros[f].datos = r.datos;
    choques.push(...r.choques.map((ruta) => ({ fichero: f, ruta })));
  }
  return choques;
}

/** Frase para el aviso: qué campos se cambiaron a la vez en los dos sitios (gana lo del cliente). */
export function textoChoques(p: Panel, choques: Choque[]) {
  if (!choques.length) return '';
  const nombres = [...new Set(choques.map((c) => `«${nombreDe(p, c.fichero, c.ruta)}»`))];
  const lista = nombres.length > 3 ? `${nombres.slice(0, 3).join(', ')} y ${nombres.length - 3} más` : nombres.join(', ');
  return ` Ojo: ${lista} también ${choques.length > 1 ? 'se habían cambiado' : 'se había cambiado'} en lo publicado. Se queda tu versión; si no es lo que quieres, corrígelo antes de publicar.`;
}
