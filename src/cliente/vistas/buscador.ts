// Buscador «¿Qué quieres cambiar?»: busca por el nombre del campo y por su texto actual, en todas las pestañas.
// Resultados paginados (6 por página); al elegir uno, lleva al campo y pone ahí el cursor.
import type { Ruta } from '../../comun/esquema.ts';
import { buscar, indexar, type Entrada } from '../../comun/indice.ts';
import { nombreIdioma } from '../../comun/idiomas.ts';
import { paginar } from '../../comun/paginas.ts';
import { recortar } from '../../comun/texto.ts';
import { h } from '../dom.ts';
import type { Panel } from '../estado.ts';
import { paginador } from './paginador.ts';

const POR_PAGINA = 6;

export function crearBuscador(p: Panel, ir: (f: string, ruta: Ruta, idioma?: string) => void) {
  const entrada = h('input', {
    id: 'micms-buscar',
    type: 'search',
    autocomplete: 'off',
    placeholder: 'Ej.: teléfono, horario, precio…',
    'aria-describedby': 'micms-buscar-estado',
  }) as HTMLInputElement;
  const estado = h('p', { id: 'micms-buscar-estado', class: 'micms-ayuda-campo', 'aria-live': 'polite' });
  const resultados = h('div', { class: 'micms-resultados' });
  let pagina = 0;

  const elegir = (e: Entrada) => {
    entrada.value = '';
    pintar();
    ir(e.fichero, e.ruta, e.idioma);
  };

  function pintar() {
    const consulta = entrada.value.trim();
    if (consulta.length < 2) {
      estado.textContent = '';
      resultados.replaceChildren();
      return;
    }
    const todas = Object.entries(p.E.ficheros).flatMap(([f, x]) => indexar(f, x.esquema, x.datos));
    const encontradas = buscar(todas, consulta);
    const pag = paginar(encontradas.length, POR_PAGINA, pagina);
    pagina = pag.pagina;
    estado.textContent = encontradas.length
      ? `${encontradas.length} resultado${encontradas.length > 1 ? 's' : ''}. Elige uno para ir a él.`
      : 'No hay nada con esas palabras. Prueba con otras (por ejemplo, el texto que quieres cambiar).';
    const pestana = (f: string) => p.E.ficheros[f].esquema.etiqueta ?? f;
    resultados.replaceChildren(
      h(
        'ul',
        { class: 'micms-lista-resultados' },
        ...encontradas.slice(pag.desde, pag.hasta).map((e) =>
          h(
            'li',
            {},
            h(
              'button',
              { type: 'button', class: 'micms-resultado', onclick: () => elegir(e) },
              h('span', { class: 'micms-r-nombre' }, e.etiqueta),
              h('span', { class: 'micms-r-camino' }, [pestana(e.fichero), ...e.camino].join(' › ') + (e.idioma ? ` (${nombreIdioma(e.idioma)})` : '')),
              e.valor ? h('span', { class: 'micms-r-valor' }, recortar(e.valor, 90)) : null,
            ),
          ),
        ),
      ),
      paginador(
        pag,
        (i) => {
          pagina = i;
          pintar();
        },
        'resultados',
        'micms-buscar',
      ) ?? '',
    );
  }

  entrada.addEventListener('input', () => {
    pagina = 0;
    pintar();
  });
  entrada.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      entrada.value = '';
      pintar();
    }
    if (e.key === 'Enter') resultados.querySelector<HTMLButtonElement>('.micms-resultado')?.click();
  });

  return h(
    'div',
    { class: 'micms-buscador', role: 'search' },
    h('label', { for: 'micms-buscar' }, '¿Qué quieres cambiar?'),
    entrada,
    estado,
    resultados,
  );
}
