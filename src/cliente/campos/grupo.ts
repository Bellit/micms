// Grupo de campos (objeto) y bloque opcional (T | null: una casilla lo activa o lo quita).
import { clave } from '../../comun/datos.ts';
import { etiquetaDe, normalizar, vacio, type Esquema, type Ruta } from '../../comun/esquema.ts';
import { h } from '../dom.ts';
import type { Ctx } from '../estado.ts';
import { contenedor, errores, fijar, idCampo, valor } from './comun.ts';

export function grupo(ctx: Ctx, f: string, n: Esquema, ruta: Ruta, sinTitulo: boolean) {
  const v = (valor(ctx, f, ruta) ?? {}) as Record<string, unknown>;
  const requeridos = new Set(n.required ?? []);
  const hijos = Object.entries(n.properties ?? {})
    .filter(([, sub]) => {
      const oculto = normalizar(sub).ocultarSi;
      return !(oculto && v[oculto]);
    })
    .map(([k, sub]) => ctx.campo(f, sub, [...ruta, k], { opcional: !requeridos.has(k) }));
  const cuerpo = [n.ayuda && !sinTitulo ? h('p', { class: 'micms-ayuda-campo' }, n.ayuda) : null, ...hijos, ...errores(ctx, f, ruta)];
  if (sinTitulo) return h('div', { class: 'micms-grupo', 'data-campo': clave(f, ruta) }, ...cuerpo);
  return h('fieldset', { class: 'micms-grupo', 'data-campo': clave(f, ruta) }, h('legend', {}, etiquetaDe(n, ruta)), ...cuerpo);
}

export function anulable(ctx: Ctx, f: string, n: Esquema, ruta: Ruta) {
  const id = idCampo(f, ruta);
  const v = valor(ctx, f, ruta);
  const activo = v !== null && v !== undefined;
  const { anulable: _, ...sinNull } = n;
  return contenedor(
    f,
    ruta,
    'micms-anulable',
    h(
      'label',
      { class: 'micms-check', for: id },
      h('input', {
        id,
        type: 'checkbox',
        checked: activo,
        onchange: (e: Event) => {
          fijar(ctx, f, ruta, (e.target as HTMLInputElement).checked ? vacio(sinNull) : null);
          ctx.p.foco = id;
          ctx.cambio(true);
        },
      }),
      ` ${etiquetaDe(n, ruta)}`,
    ),
    n.ayuda ? h('p', { class: 'micms-ayuda-campo' }, n.ayuda) : null,
    activo ? ctx.campo(f, { ...sinNull, anyOf: undefined, anulable: false } as Esquema, ruta, { sinTitulo: true }) : null,
    ...errores(ctx, f, ruta),
  );
}
