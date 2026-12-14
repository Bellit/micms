// Lista de elementos, paginada: subir, bajar, quitar y añadir dentro de los límites del esquema.
// Textos cortos en filas (10 por página); objetos y fotos en tarjetas plegables (5 por página).
// Se ordena con las flechas ↑ ↓ (también con teclado y entre páginas) o arrastrando el asa ⠿ (dentro de la página).
import { clave, mover as intercambiar, moverA } from '../../comun/datos.ts';
import { etiquetaDe, normalizar, tipoDe, vacio, type Esquema, type Ruta } from '../../comun/esquema.ts';
import { textoVisible } from '../../comun/idiomas.ts';
import { paginaDe, paginar, tamPagina } from '../../comun/paginas.ts';
import { idDe, recortar } from '../../comun/texto.ts';
import { h } from '../dom.ts';
import { hayErrorDentro, type Ctx, type Panel } from '../estado.ts';
import { paginador } from '../vistas/paginador.ts';
import { asa } from './arrastre.ts';
import { errores, fijar, valor } from './comun.ts';
import { listaNumeros } from './simples.ts';

/** Resumen de una línea de un elemento: su primer texto (en el idioma elegido, si es traducible). */
function resumen(v: unknown, item: Esquema, p: Panel) {
  const textoDe = (e: Esquema | undefined, x: unknown) => (e && normalizar(e).traducible ? textoVisible(x, p.idiomas, p.idioma) : x);
  const t = item.properties
    ? Object.entries((v ?? {}) as Record<string, unknown>)
        .map(([k, x]) => textoDe(item.properties![k], x))
        .find((x) => typeof x === 'string' && x)
    : textoDe(item, v);
  return recortar(String(t ?? ''), 70) || '(vacío)';
}

export function lista(ctx: Ctx, f: string, n: Esquema, ruta: Ruta, sinTitulo: boolean) {
  const item = normalizar(n.items ?? {});
  const ti = tipoDe(item);
  if (ti === 'number' || ti === 'integer') return listaNumeros(ctx, f, n, ruta);

  const p = ctx.p;
  const k = clave(f, ruta);
  const valores = (valor(ctx, f, ruta) as unknown[]) ?? [];
  const [min, max] = [n.minItems ?? 0, n.maxItems ?? Infinity];
  const simple = ti === 'string' && item.tipo !== 'imagen';
  const por = tamPagina(n);
  const pag = paginar(valores.length, por, p.paginas.get(k) ?? 0);
  const nombreItem = (item.etiqueta ?? 'elemento').toLowerCase();
  const claveItem = (i: number) => clave(f, [...ruta, i]);
  const idBoton = (i: number, accion: string) => `${idDe(claveItem(i))}-${accion}`;

  /** Cambia la lista y repinta; `foco`: qué botón debe tener el foco después. */
  const aplicar = (l: unknown[], foco: string | null) => {
    fijar(ctx, f, ruta, l);
    p.foco = foco;
    ctx.cambio(true);
  };
  const mover = (i: number, d: number) => {
    const j = i + d;
    // Las tarjetas abiertas siguen a su elemento.
    const [ai, aj] = [p.abiertos.has(claveItem(i)), p.abiertos.has(claveItem(j))];
    p.abiertos[aj ? 'add' : 'delete'](claveItem(i));
    p.abiertos[ai ? 'add' : 'delete'](claveItem(j));
    p.paginas.set(k, paginaDe(j, por)); // la página sigue al elemento
    const accion = d < 0 ? 'subir' : 'bajar';
    const limite = d < 0 ? j === 0 : j === valores.length - 1;
    aplicar(intercambiar(valores, i, j), idBoton(j, limite ? (d < 0 ? 'bajar' : 'subir') : accion));
  };
  /** Al soltar un elemento arrastrado: las tarjetas abiertas y la página lo siguen. */
  const recolocar = (desde: number, hasta: number) => {
    const abiertas = moverA(valores.map((_, j) => p.abiertos.has(claveItem(j))), desde, hasta);
    abiertas.forEach((a, j) => p.abiertos[a ? 'add' : 'delete'](claveItem(j)));
    p.paginas.set(k, paginaDe(hasta, por));
    aplicar(moverA(valores, desde, hasta), null);
  };
  const quitar = (i: number) => {
    const v = valores[i];
    const tieneAlgo = v && (typeof v !== 'object' || Object.values(v).some((x) => x !== '' && x !== null && x !== undefined));
    if (tieneAlgo && !confirm(`¿Quitar «${resumen(v, item, p)}»? Podrás recuperarlo con «Deshacer cambios» mientras no publiques.`)) return;
    for (const a of [...p.abiertos]) if (a.startsWith(`${k}.`)) p.abiertos.delete(a);
    const l = valores.slice();
    l.splice(i, 1);
    p.paginas.set(k, paginaDe(Math.min(i, l.length - 1), por));
    aplicar(l, `${idDe(k)}-anadir`);
  };
  const anadir = () => {
    const i = valores.length;
    p.abiertos.add(claveItem(i));
    p.paginas.set(k, paginaDe(i, por));
    // El foco va al primer campo del elemento nuevo (se busca tras repintar).
    p.foco = `${idDe(claveItem(i))}*`;
    fijar(ctx, f, ruta, [...valores, vacio(item)]);
    ctx.cambio(true);
  };

  const controles = (i: number) =>
    h(
      'div',
      { class: 'micms-controles' },
      h('button', { type: 'button', id: idBoton(i, 'subir'), class: 'micms-mini', disabled: i === 0, onclick: () => mover(i, -1), 'aria-label': `Subir ${nombreItem} ${i + 1}`, title: 'Subir' }, '↑'),
      h('button', { type: 'button', id: idBoton(i, 'bajar'), class: 'micms-mini', disabled: i === valores.length - 1, onclick: () => mover(i, 1), 'aria-label': `Bajar ${nombreItem} ${i + 1}`, title: 'Bajar' }, '↓'),
      h('button', { type: 'button', id: idBoton(i, 'quitar'), class: 'micms-mini quitar', disabled: valores.length <= min, onclick: () => quitar(i), 'aria-label': `Quitar ${nombreItem} ${i + 1}`, title: 'Quitar' }, '✕'),
    );

  const elementos: HTMLElement[] = [];
  for (let i = pag.desde; i < pag.hasta; i++) {
    if (simple) {
      elementos.push(h('div', { class: 'micms-fila', 'data-indice': i }, valores.length > 1 ? asa(i, recolocar) : null, ctx.campo(f, n.items!, [...ruta, i]), controles(i)));
      continue;
    }
    const ki = claveItem(i);
    const d = h(
      'details',
      { class: 'micms-tarjeta', 'data-indice': i, open: p.abiertos.has(ki) || hayErrorDentro(p, f, [...ruta, i]), ontoggle: () => (d.open ? p.abiertos.add(ki) : p.abiertos.delete(ki)) },
      h('summary', {}, valores.length > 1 ? asa(i, recolocar) : null, h('span', { class: 'micms-resumen' }, `${i + 1}. ${resumen(valores[i], item, p)}`), controles(i)),
      ctx.campo(f, n.items!, [...ruta, i], { sinTitulo: true }),
    ) as HTMLDetailsElement;
    elementos.push(d);
  }

  const cuenta = `${valores.length} ${valores.length === 1 ? nombreItem : 'en total'}${Number.isFinite(max) ? ` · máximo ${max}` : ''}${min ? ` · mínimo ${min}` : ''}`;
  const irPagina = (i: number) => {
    p.paginas.set(k, i);
    p.foco = null;
    ctx.cambio(true);
  };
  return h(
    'div',
    { class: 'micms-lista', 'data-campo': k, id: idDe(k), tabindex: -1 },
    !sinTitulo ? h('div', { class: 'micms-etiqueta' }, h('span', { class: 'micms-titulo-lista' }, etiquetaDe(n, ruta))) : null,
    n.ayuda && !sinTitulo ? h('p', { class: 'micms-ayuda-campo' }, n.ayuda) : null,
    h('p', { class: 'micms-cuenta' }, cuenta),
    ...elementos,
    paginador(pag, irPagina, etiquetaDe(n, ruta).toLowerCase(), idDe(k)),
    ...errores(ctx, f, ruta),
    h('button', { type: 'button', id: `${idDe(k)}-anadir`, class: 'micms-btn secundario', disabled: valores.length >= max, onclick: anadir }, `+ Añadir ${nombreItem}`),
  );
}
