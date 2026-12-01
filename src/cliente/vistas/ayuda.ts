// «Cómo funciona»: ayuda plegable de la cabecera.
import { h } from '../dom.ts';
import type { Panel } from '../estado.ts';

export function ayuda(p: Panel) {
  const m = Object.entries(p.E.marcadores);
  return h(
    'details',
    { class: 'micms-ayuda' },
    h('summary', {}, 'Cómo funciona'),
    h(
      'ul',
      {},
      h('li', {}, 'Busca arriba lo que quieras cambiar, o ve por las pestañas y sus secciones.'),
      h('li', {}, 'Nada se guarda hasta que pulses «Publicar». Un punto marca lo que tiene cambios sin publicar.'),
      h('li', {}, 'Al publicar, la web se actualiza sola en uno o dos minutos.'),
      h('li', {}, 'En los titulares, entre asteriscos se subraya (', h('code', {}, '*así*'), ') y entre corchetes sale como etiqueta (', h('code', {}, '[así]'), ').'),
      m.length ? h('li', {}, 'Puedes usar estos marcadores, que se cambian solos por su valor: ', ...m.flatMap(([k, v], i) => [i ? ', ' : '', h('code', { title: v }, `{${k}}`)])) : null,
      h('li', {}, 'Los límites de caracteres son los que caben en el diseño sin romperlo.'),
    ),
  );
}
