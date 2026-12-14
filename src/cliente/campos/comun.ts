// Piezas comunes de los campos: valor, etiqueta, ayuda y errores.
import { clave, obtener, poner } from '../../comun/datos.ts';
import { etiquetaDe, type Esquema, type Ruta } from '../../comun/esquema.ts';
import { nombreIdioma } from '../../comun/idiomas.ts';
import { idDe } from '../../comun/texto.ts';
import { h, type Hijo } from '../dom.ts';
import { datosDe, erroresDe, type Ctx } from '../estado.ts';

export const valor = (ctx: Ctx, f: string, ruta: Ruta) => obtener(datosDe(ctx.p, f), ruta);
export const fijar = (ctx: Ctx, f: string, ruta: Ruta, v: unknown) => poner(datosDe(ctx.p, f), ruta, v);

/** `id` estable del control de un campo (el mismo en cada repintado: el foco puede volver a él). */
export const idCampo = (f: string, ruta: Ruta) => idDe(clave(f, ruta));

/** Mensajes de error del servidor para este campo (en un texto traducible, también los de cada idioma). */
export const errores = (ctx: Ctx, f: string, ruta: Ruta, idiomas: string[] = []) => [
  ...erroresDe(ctx.p, f, ruta).map((e) => h('p', { class: 'micms-error', role: 'alert' }, e.mensaje)),
  ...idiomas.flatMap((i) => erroresDe(ctx.p, f, [...ruta, i]).map((e) => h('p', { class: 'micms-error', role: 'alert' }, `En ${nombreIdioma(i)}: ${e.mensaje}`))),
];

/** Etiqueta (con un extra a la derecha, como el contador) y ayuda. */
export function cabecera(n: Esquema, ruta: Ruta, id: string, extra?: HTMLElement | null): Hijo[] {
  return [
    h('div', { class: 'micms-etiqueta' }, h('label', { for: id }, etiquetaDe(n, ruta)), extra ?? null),
    n.ayuda ? h('p', { class: 'micms-ayuda-campo', id: `${id}-ayuda` }, n.ayuda) : null,
  ];
}

/** Envoltorio de un campo: lleva `data-campo` para poder llevar al cliente a él (errores, buscador). */
export const contenedor = (f: string, ruta: Ruta, clase: string, ...hijos: Hijo[]) => h('div', { class: clase, 'data-campo': clave(f, ruta) }, ...hijos);
