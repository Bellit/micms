// Campos de un solo control: número, sí/no, desplegable (z.enum) y lista de números en una línea.
import { etiquetaDe, type Esquema, type Ruta } from '../../comun/esquema.ts';
import { h } from '../dom.ts';
import type { Ctx } from '../estado.ts';
import { cabecera, contenedor, errores, fijar, idCampo, valor } from './comun.ts';

export function numero(ctx: Ctx, f: string, n: Esquema, ruta: Ruta, opcional: boolean) {
  const id = idCampo(f, ruta);
  const control = h('input', { id, type: 'number', step: 'any', inputMode: 'decimal', min: n.minimum, max: n.maximum, class: 'micms-numero' }) as HTMLInputElement;
  const v = valor(ctx, f, ruta);
  control.value = v === undefined || v === null ? '' : String(v);
  const problema = h('p', { class: 'micms-error', hidden: true });
  control.addEventListener('input', () => {
    const vacio = control.value.trim() === '';
    const x = control.valueAsNumber;
    // Vacío en un número obligatorio: se avisa y se conserva el valor anterior (antes se perdía sin avisar).
    const mal = (vacio && !opcional) || (!vacio && Number.isNaN(x));
    problema.hidden = !mal;
    problema.textContent = mal ? 'Escribe un número.' : '';
    if (!mal) fijar(ctx, f, ruta, vacio ? undefined : x);
    ctx.cambio();
  });
  return contenedor(f, ruta, 'micms-campo', ...cabecera(n, ruta, id), control, problema, ...errores(ctx, f, ruta));
}

export function siNo(ctx: Ctx, f: string, n: Esquema, ruta: Ruta, opcional: boolean) {
  const id = idCampo(f, ruta);
  return contenedor(
    f,
    ruta,
    'micms-campo',
    h(
      'label',
      { class: 'micms-check', for: id },
      h('input', {
        id,
        type: 'checkbox',
        checked: Boolean(valor(ctx, f, ruta)),
        onchange: (e: Event) => {
          const marcado = (e.target as HTMLInputElement).checked;
          fijar(ctx, f, ruta, marcado ? true : opcional ? undefined : false);
          ctx.p.foco = id;
          ctx.cambio(true); // puede mostrar u ocultar otros campos (ocultarSi)
        },
      }),
      ` ${etiquetaDe(n, ruta)}`,
    ),
    n.ayuda ? h('p', { class: 'micms-ayuda-campo' }, n.ayuda) : null,
    ...errores(ctx, f, ruta),
  );
}

/** z.enum([...]): lista cerrada. `.meta({ opciones: { valor: 'Texto visible' } })` pone nombres legibles. */
export function desplegable(ctx: Ctx, f: string, n: Esquema, ruta: Ruta) {
  const id = idCampo(f, ruta);
  const actual = String(valor(ctx, f, ruta) ?? '');
  const nombres = n.opciones ?? {};
  const sel = h(
    'select',
    { id, class: 'micms-desplegable', 'aria-describedby': n.ayuda ? `${id}-ayuda` : undefined },
    ...(n.enum as string[]).map((v) => h('option', { value: v, selected: v === actual }, nombres[v] ?? v)),
  ) as HTMLSelectElement;
  sel.addEventListener('change', () => {
    fijar(ctx, f, ruta, sel.value);
    ctx.cambio();
  });
  return contenedor(f, ruta, 'micms-campo', ...cabecera(n, ruta, id), sel, ...errores(ctx, f, ruta));
}

/** Lista de números en una sola línea: «27; 26,1; 25,3». */
export function listaNumeros(ctx: Ctx, f: string, n: Esquema, ruta: Ruta) {
  const id = idCampo(f, ruta);
  const v = (valor(ctx, f, ruta) as number[]) ?? [];
  const control = h('input', { id, type: 'text', inputMode: 'decimal', value: v.map((x) => String(x).replace('.', ',')).join('; ') }) as HTMLInputElement;
  const problema = h('p', { class: 'micms-error', hidden: true });
  control.addEventListener('input', () => {
    const nums = control.value
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Number(s.replace(',', '.')));
    const mal = nums.some(Number.isNaN);
    problema.hidden = !mal;
    problema.textContent = mal ? 'Escribe solo números separados por punto y coma (;).' : '';
    if (!mal) fijar(ctx, f, ruta, nums);
    ctx.cambio();
  });
  const limites = [n.minItems && `mínimo ${n.minItems}`, n.maxItems && `máximo ${n.maxItems}`].filter(Boolean).join(', ');
  const ayuda = [n.ayuda, `Separados por punto y coma${limites ? ` (${limites})` : ''}.`].filter(Boolean).join(' ');
  return contenedor(f, ruta, 'micms-campo', ...cabecera({ ...n, ayuda }, ruta, id), control, problema, ...errores(ctx, f, ruta));
}
