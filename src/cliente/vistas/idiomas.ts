// Selector de idioma: qué versión de los textos se está escribiendo y cuánto falta por traducir en la pestaña.
// Solo sale si la web tiene más de un idioma y la pestaña tiene textos traducibles.
import { idiomasDe, nombreIdioma, sinTraducir } from '../../comun/idiomas.ts';
import { h } from '../dom.ts';
import { datosDe, type Ctx } from '../estado.ts';
import { irA } from '../navegacion.ts';

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function selectorIdioma(ctx: Ctx, f: string) {
  const p = ctx.p;
  const esquema = p.E.ficheros[f].esquema;
  const idiomas = idiomasDe(esquema);
  if (idiomas.length < 2) return null;
  const principal = idiomas[0];
  const pendientes = (i: string) => (i === principal ? [] : sinTraducir(esquema, datosDe(p, f), i));

  const botones = idiomas.map((i) => {
    const cuenta = h('span', { class: 'micms-faltan' });
    ctx.previsualizar(() => {
      const n = pendientes(i).length;
      cuenta.textContent = n ? `${n === 1 ? 'falta' : 'faltan'} ${n}` : '';
      cuenta.hidden = !n;
    });
    const id = `micms-idioma-${i}`;
    const elegir = () => {
      p.idioma = i;
      p.foco = id;
      ctx.cambio(true);
    };
    return h('button', { type: 'button', id, 'aria-pressed': String(p.idioma === i), onclick: elegir }, mayuscula(nombreIdioma(i)), cuenta);
  });

  const traduciendo = p.idioma !== principal;
  const siguiente = h('button', { type: 'button', id: 'micms-sin-traducir', class: 'micms-btn' }, 'Ir a un texto sin traducir');
  siguiente.addEventListener('click', () => {
    const ruta = pendientes(p.idioma)[0];
    if (!ruta) return;
    p.foco = irA(p, f, ruta, p.idioma);
    ctx.cambio(true);
  });
  ctx.previsualizar(() => (siguiente.hidden = !traduciendo || !pendientes(p.idioma).length));

  return h(
    'div',
    { class: 'micms-idiomas' },
    h('div', { class: 'micms-idiomas-botones', role: 'group', 'aria-label': 'Idioma de los textos' }, ...botones),
    traduciendo ? h('p', { class: 'micms-ayuda-campo' }, `Escribes en ${nombreIdioma(p.idioma)}. Las fotos, los números y el orden son los mismos en todos los idiomas.`) : null,
    siguiente,
  );
}
