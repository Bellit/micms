// «‹ Anterior · Página 2 de 3 · Siguiente ›». No se pinta si solo hay una página.
import type { Pagina } from '../../comun/paginas.ts';
import { h } from '../dom.ts';

export function paginador(pag: Pagina, ir: (pagina: number) => void, nombre: string, idBase: string) {
  if (pag.paginas <= 1) return null;
  return h(
    'nav',
    { class: 'micms-paginador', 'aria-label': `Páginas de ${nombre}` },
    h('button', { type: 'button', id: `${idBase}-ant`, class: 'micms-btn', disabled: pag.pagina === 0, onclick: () => ir(pag.pagina - 1) }, '‹ Anterior'),
    h('span', { class: 'micms-pagina', 'aria-live': 'polite' }, `Página ${pag.pagina + 1} de ${pag.paginas}`),
    h('button', { type: 'button', id: `${idBase}-sig`, class: 'micms-btn', disabled: pag.pagina >= pag.paginas - 1, onclick: () => ir(pag.pagina + 1) }, 'Siguiente ›'),
  );
}
