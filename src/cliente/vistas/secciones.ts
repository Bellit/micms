// «Orden y visibilidad»: las secciones de la página, para moverlas (flechas o arrastrando) y ocultarlas.
// Las fijas salen en su sitio, sin controles. Los textos de una sección oculta se conservan.
import { igual, mover, moverA, type Datos } from '../../comun/datos.ts';
import { etiquetaDe, normalizar } from '../../comun/esquema.ts';
import { reparto } from '../../comun/secciones.ts';
import { h } from '../dom.ts';
import { asa } from '../campos/arrastre.ts';
import { errores } from '../campos/comun.ts';
import { datosDe, type Ctx } from '../estado.ts';

const idBoton = (k: string, accion: string) => `micms-orden-${k}-${accion}`;

/** Guarda el orden o las ocultas. Si queda como lo publicado, deja el valor publicado: no cuenta como cambio. */
function guardar(ctx: Ctx, f: string, nuevo: { movibles?: string[]; ocultas?: string[] }) {
  const { esquema } = ctx.p.E.ficheros[f];
  const datos = datosDe(ctx.p, f);
  const antes = ctx.p.original[f];
  const r = reparto(esquema, datos)!;
  const o = reparto(esquema, antes)!;
  const movibles = nuevo.movibles ?? r.movibles;
  const ocultas = nuevo.ocultas ?? r.ocultas;
  const mismoOrden = igual(movibles, o.movibles);
  const mismasOcultas = igual([...ocultas].sort(), [...o.ocultas].sort());
  const publicado = antes[r.campo] as Datos | undefined;
  if (mismoOrden && mismasOcultas && publicado === undefined) delete datos[r.campo];
  else
    datos[r.campo] = {
      orden: mismoOrden ? (publicado?.orden ?? []) : movibles,
      ocultas: mismasOcultas ? (publicado?.ocultas ?? []) : ocultas,
    };
}

export function ordenSecciones(ctx: Ctx, f: string, editar: (clave: string) => void) {
  const raiz = normalizar(ctx.p.E.ficheros[f].esquema);
  const r = reparto(raiz, datosDe(ctx.p, f))!;
  const nombre = (k: string) => etiquetaDe(normalizar(raiz.properties![k]), [k]);

  const aplicar = (nuevo: { movibles?: string[]; ocultas?: string[] }, foco: string | null) => {
    guardar(ctx, f, nuevo);
    ctx.p.foco = foco;
    ctx.cambio(true);
  };
  const subirBajar = (i: number, d: number) => {
    const j = i + d;
    const limite = d < 0 ? j === 0 : j === r.movibles.length - 1;
    const accion = d < 0 === !limite ? 'subir' : 'bajar'; // en el extremo, ese botón se desactiva: foco al otro
    aplicar({ movibles: mover(r.movibles, i, j) }, idBoton(r.movibles[i], accion));
  };
  const alternar = (k: string, visible: boolean) =>
    aplicar({ ocultas: visible ? r.ocultas.filter((x) => x !== k) : [...r.ocultas, k] }, idBoton(k, 'visible'));

  const filas = r.orden.map((k) => {
    const modo = r.modos[k];
    const i = r.movibles.indexOf(k);
    const oculta = r.ocultas.includes(k);
    return h(
      'li',
      { class: `micms-orden-fila${oculta ? ' oculta' : ''}`, 'data-indice': modo === 'fija' ? undefined : i },
      modo === 'fija' || r.movibles.length < 2 ? h('span', { class: 'micms-sin-asa', 'aria-hidden': 'true' }) : asa(i, (desde, hasta) => aplicar({ movibles: moverA(r.movibles, desde, hasta) }, null)),
      h('button', { type: 'button', class: 'micms-orden-nombre', onclick: () => editar(k), title: 'Editar esta sección' }, nombre(k)),
      modo === 'libre'
        ? h(
            'label',
            { class: 'micms-check' },
            h('input', { type: 'checkbox', id: idBoton(k, 'visible'), checked: !oculta, 'aria-label': `Enseñar «${nombre(k)}» en la web`, onchange: (e: Event) => alternar(k, (e.target as HTMLInputElement).checked) }),
            oculta ? 'Oculta' : 'Visible',
          )
        : h('span', { class: 'micms-orden-nota' }, modo === 'fija' ? 'Siempre aquí' : 'Siempre visible'),
      modo === 'fija'
        ? null
        : h(
            'div',
            { class: 'micms-controles' },
            h('button', { type: 'button', id: idBoton(k, 'subir'), class: 'micms-mini', disabled: i === 0, onclick: () => subirBajar(i, -1), 'aria-label': `Subir «${nombre(k)}»`, title: 'Subir' }, '↑'),
            h('button', { type: 'button', id: idBoton(k, 'bajar'), class: 'micms-mini', disabled: i === r.movibles.length - 1, onclick: () => subirBajar(i, 1), 'aria-label': `Bajar «${nombre(k)}»`, title: 'Bajar' }, '↓'),
          ),
    );
  });
  return h('div', {}, h('ol', { class: 'micms-orden micms-lista' }, ...filas), ...errores(ctx, f, [r.campo]));
}

/** En la pantalla de una sección oculta: se dice y se puede volver a enseñar desde ahí. */
export function avisoOculta(ctx: Ctx, f: string, k: string) {
  const mostrar = () => {
    const r = reparto(ctx.p.E.ficheros[f].esquema, datosDe(ctx.p, f))!;
    guardar(ctx, f, { ocultas: r.ocultas.filter((x) => x !== k) });
    ctx.p.foco = 'micms-titulo-seccion';
    ctx.cambio(true);
  };
  return h('div', { class: 'micms-aviso-oculta' }, h('p', {}, 'Esta sección está oculta: no sale en la web.'), h('button', { type: 'button', class: 'micms-btn', onclick: mostrar }, 'Mostrar en la web'));
}
