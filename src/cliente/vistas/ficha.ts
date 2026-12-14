// Contenido de un fichero, una sección cada vez: índice numerado arriba, la sección y «Anterior / Siguiente».
// Así nunca hay una página larguísima: en la Plantilla, «Textos de la web» tiene 13 secciones.
import { normalizar } from '../../comun/esquema.ts';
import { GENERAL, GOOGLE, ORDEN, seccionesDe, type Seccion } from '../../comun/secciones.ts';
import { recortar } from '../../comun/texto.ts';
import { h } from '../dom.ts';
import { cambiadoEn, hayErrorDentro, type Ctx } from '../estado.ts';
import { vistaGoogle } from './google.ts';
import { avisoOculta, ordenSecciones } from './secciones.ts';

const idSeccion = (i: number) => `micms-seccion-${i}`;

export function ficha(ctx: Ctx, f: string) {
  const p = ctx.p;
  const esquema = normalizar(p.E.ficheros[f].esquema);
  const secciones = seccionesDe(esquema, p.E.ficheros[f].datos);
  if (!secciones.length) return h('p', { class: 'micms-ayuda-campo' }, 'Este fichero no tiene nada que editar.');
  // Al abrir: la primera con contenido («Orden y visibilidad» está delante, pero no es lo que se viene a cambiar).
  const elegida = secciones.findIndex((s) => s.id === p.seccion[f]);
  const i = elegida >= 0 ? elegida : Math.max(0, secciones.findIndex((s) => s.id !== ORDEN));
  const actual = secciones[i];
  p.seccion[f] = actual.id;

  // Al cambiar de sección, el foco (y la vista) van a su título.
  const ir = (j: number) => {
    p.seccion[f] = secciones[j].id;
    p.foco = 'micms-titulo-seccion';
    ctx.cambio(true);
  };
  const conError = (s: Seccion) => s.claves.some((k) => hayErrorDentro(p, f, [k]));

  const indice =
    secciones.length > 1
      ? h(
          'nav',
          { class: 'micms-indice', 'aria-label': 'Secciones' },
          h(
            'ol',
            {},
            ...secciones.map((s, j) =>
              h(
                'li',
                {},
                h(
                  'button',
                  { type: 'button', id: idSeccion(j), 'data-claves': s.claves.join(','), 'aria-current': j === i ? 'step' : undefined, onclick: () => ir(j) },
                  h('span', { class: 'micms-indice-num' }, String(j + 1)),
                  ` ${s.titulo}`,
                  s.oculta ? h('span', { class: 'micms-oculta' }, 'oculta') : null,
                  h('span', { class: 'micms-punto', title: 'Cambios sin publicar', hidden: !cambiadoEn(p, f, s.claves) }, h('span', { class: 'micms-oculto-lector' }, ' (con cambios)')),
                  conError(s) ? h('span', { class: 'micms-num', title: 'Con errores' }, '!') : null,
                ),
              ),
            ),
          ),
        )
      : null;

  // En pantallas estrechas, el índice es un desplegable (la lista de botones ocuparía media pantalla).
  const selector =
    secciones.length > 1
      ? h(
          'label',
          { class: 'micms-indice-movil' },
          h('span', {}, 'Sección'),
          (() => {
            const sel = h(
              'select',
              { id: 'micms-seccion-movil' },
              ...secciones.map((s, j) =>
                h('option', { value: String(j), selected: j === i }, `${j + 1}. ${s.titulo}${s.oculta ? ' (oculta)' : ''}${conError(s) ? ' (con errores)' : cambiadoEn(p, f, s.claves) ? ' (con cambios)' : ''}`),
              ),
            ) as HTMLSelectElement;
            sel.addEventListener('change', () => ir(Number(sel.value)));
            return sel;
          })(),
        )
      : null;

  const raiz = esquema.properties ?? {};
  const sueltos = () => actual.claves.map((k) => ctx.campo(f, raiz[k], [k], { opcional: !(esquema.required ?? []).includes(k) }));
  const cuerpo =
    actual.id === GOOGLE
      ? [vistaGoogle(ctx, f), ...sueltos()]
      : actual.id === ORDEN
        ? [ordenSecciones(ctx, f, (id) => ir(secciones.findIndex((s) => s.id === id)))]
      : actual.id === GENERAL
        ? sueltos()
        : [ctx.campo(f, raiz[actual.id], [actual.id], { sinTitulo: true })];

  const pie =
    secciones.length > 1
      ? h(
          'nav',
          { class: 'micms-paginador micms-pie-seccion', 'aria-label': 'Cambiar de sección' },
          h('button', { type: 'button', id: 'micms-sec-ant', class: 'micms-btn', disabled: i === 0, onclick: () => ir(i - 1) }, i > 0 ? `‹ ${recortar(secciones[i - 1].titulo, 28)}` : '‹ Anterior'),
          h('span', { class: 'micms-pagina' }, `Sección ${i + 1} de ${secciones.length}`),
          h(
            'button',
            { type: 'button', id: 'micms-sec-sig', class: 'micms-btn', disabled: i === secciones.length - 1, onclick: () => ir(i + 1) },
            i < secciones.length - 1 ? `${recortar(secciones[i + 1].titulo, 28)} ›` : 'Siguiente ›',
          ),
        )
      : null;

  return h(
    'div',
    { class: 'micms-ficha' },
    indice,
    selector,
    h(
      'section',
      { class: 'micms-seccion', 'aria-labelledby': 'micms-titulo-seccion' },
      h('h2', { id: 'micms-titulo-seccion', class: 'micms-titulo-seccion', tabindex: -1 }, actual.titulo),
      actual.ayuda ? h('p', { class: 'micms-ayuda-campo' }, actual.ayuda) : null,
      actual.oculta ? avisoOculta(ctx, f, actual.id) : null,
      ...cuerpo,
    ),
    pie,
  );
}
