// Avisos de arriba (publicación, errores generales). Tienen su propio hueco y se pintan aparte:
// mientras se espera la publicación, cambiarlos no repinta el formulario (no se pierde lo que se escribe).
import { h } from '../dom.ts';
import type { Panel } from '../estado.ts';

export function pintarAvisos(cont: HTMLElement, p: Panel, urlWeb: string) {
  const a = p.aviso;
  const avisos: HTMLElement[] = [];
  if (a) avisos.push(h('p', { class: `micms-aviso ${a.tipo}`, role: a.tipo === 'err' ? 'alert' : 'status' }, a.texto, a.enlace ? h('a', { href: urlWeb, target: '_blank', rel: 'noopener' }, ' Ver la web') : null));
  for (const e of p.errores.filter((x) => !x.ruta?.length)) avisos.push(h('p', { class: 'micms-aviso err', role: 'alert' }, e.fichero ? `${e.fichero}: ${e.mensaje}` : e.mensaje));
  cont.replaceChildren(...avisos);
}
