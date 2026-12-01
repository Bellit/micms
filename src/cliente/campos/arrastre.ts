// Ordenar arrastrando: un asa (⠿) en cada fila o tarjeta de una lista. Funciona con ratón, dedo y lápiz
// (Pointer Events). Solo dentro de la página visible; para llevar un elemento a otra página, las flechas ↑ ↓,
// que también son la forma de hacerlo con teclado (el asa no recibe el foco).
import { h } from '../dom.ts';

/**
 * Asa para arrastrar el elemento `i` de la lista. Los elementos de la página llevan `data-indice` y están
 * dentro de `contenedor` (el que tiene la clase `micms-lista`). Al soltar, `soltar(desde, hasta)`.
 */
export function asa(i: number, soltar: (desde: number, hasta: number) => void) {
  const el = h('span', { class: 'micms-asa', 'aria-hidden': 'true', title: 'Arrastra para cambiar el orden' }, '⠿');
  // Dentro de un <summary>, que el clic no pliegue la tarjeta.
  el.addEventListener('click', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const lista = el.closest('.micms-lista');
    if (!lista) return;
    const items = [...lista.querySelectorAll<HTMLElement>(':scope > [data-indice]')];
    const origen = items.find((x) => Number(x.dataset.indice) === i);
    if (!origen || items.length < 2) return;
    const otros = items.filter((x) => x !== origen);
    const primero = Number(items[0].dataset.indice);
    let destino = i;
    el.setPointerCapture(e.pointerId);
    origen.classList.add('micms-arrastrando');
    document.body.classList.add('micms-arrastre');

    const marcar = (y: number) => {
      // Cuántos de los demás quedan por encima del puntero → posición nueva dentro de la página.
      const c = otros.filter((x) => {
        const r = x.getBoundingClientRect();
        return r.top + r.height / 2 < y;
      }).length;
      destino = primero + c;
      otros.forEach((x, j) => {
        x.classList.toggle('micms-destino-antes', j === c);
        x.classList.toggle('micms-destino-despues', c === otros.length && j === otros.length - 1);
      });
      // Cerca de los bordes de la pantalla, desplaza (tarjetas abiertas largas).
      if (y < 70) scrollBy(0, -12);
      else if (y > innerHeight - 110) scrollBy(0, 12);
    };
    const terminar = (aplicar: boolean) => {
      el.removeEventListener('pointermove', mover);
      el.removeEventListener('pointerup', fin);
      el.removeEventListener('pointercancel', cancelar);
      removeEventListener('keydown', tecla, true);
      origen.classList.remove('micms-arrastrando');
      document.body.classList.remove('micms-arrastre');
      otros.forEach((x) => x.classList.remove('micms-destino-antes', 'micms-destino-despues'));
      if (aplicar && destino !== i) soltar(i, destino);
    };
    const mover = (ev: PointerEvent) => marcar(ev.clientY);
    const fin = () => terminar(true);
    const cancelar = () => terminar(false);
    const tecla = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      terminar(false);
    };
    el.addEventListener('pointermove', mover);
    el.addEventListener('pointerup', fin);
    el.addEventListener('pointercancel', cancelar);
    addEventListener('keydown', tecla, true);
  });
  return el;
}
