// Avisos (publicación, conflictos, errores generales). Van en la barra fija, junto a «Publicar», para que se vean
// aunque el cliente haya bajado por el formulario. Tienen su propio hueco y se pintan aparte:
// mientras se espera la publicación, cambiarlos no repinta el formulario (no se pierde lo que se escribe).
import { h } from '../dom.ts';
import type { Panel } from '../estado.ts';

export function pintarAvisos(cont: HTMLElement, p: Panel, urlWeb: string, cerrar: () => void) {
  const a = p.aviso;
  const avisos: HTMLElement[] = [];
  if (a) avisos.push(h('p', { class: `micms-aviso ${a.tipo}`, role: a.tipo === 'err' ? 'alert' : undefined }, a.texto, a.enlace ? h('a', { href: urlWeb, target: '_blank', rel: 'noopener' }, ' Ver la web') : null));
  for (const e of p.errores.filter((x) => !x.ruta?.length)) avisos.push(h('p', { class: 'micms-aviso err', role: 'alert' }, e.fichero ? `${e.fichero}: ${e.mensaje}` : e.mensaje));
  if (avisos.length) avisos.push(h('button', { type: 'button', class: 'micms-mini micms-cerrar-aviso', 'aria-label': 'Cerrar el aviso', title: 'Cerrar', onclick: cerrar }, '✕'));
  cont.replaceChildren(...avisos);
}
