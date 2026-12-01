// Paginación: el panel nunca muestra listas sin fin.
import { normalizar, tipoDe, type Esquema } from './esquema.ts';

export type Pagina = { pagina: number; paginas: number; desde: number; hasta: number };

/** Qué elementos van en la página pedida (empieza en 0; si se sale, se ajusta a la última o la primera). */
export function paginar(total: number, porPagina: number, pagina: number): Pagina {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const p = Math.min(Math.max(0, Math.trunc(pagina) || 0), paginas - 1);
  return { pagina: p, paginas, desde: p * porPagina, hasta: Math.min(total, (p + 1) * porPagina) };
}

/** Página en la que está el elemento `indice`. */
export const paginaDe = (indice: number, porPagina: number) => Math.floor(Math.max(0, indice) / porPagina);

/** Elementos por página de una lista: textos cortos en filas (10); tarjetas (5). */
export function tamPagina(lista: Esquema) {
  const item = normalizar(lista.items ?? {});
  return tipoDe(item) === 'string' && item.tipo !== 'imagen' ? 10 : 5;
}
