// Barra fija de abajo: avisos, estado de los cambios, «Deshacer cambios» y «Publicar».
// Se actualiza sola en cada cambio sin repintar el resto (para no quitar el foco al escribir).
import { h } from '../dom.ts';
import { cambiados, type Panel } from '../estado.ts';

export function crearBarra(p: Panel, avisos: HTMLElement, acciones: { deshacer: () => void; publicar: () => void }) {
  const estado = h('p', { class: 'micms-estado', 'aria-live': 'polite' });
  const deshacer = h('button', { type: 'button', class: 'micms-btn secundario', onclick: acciones.deshacer }, 'Deshacer cambios') as HTMLButtonElement;
  const publicar = h('button', { type: 'button', class: 'micms-btn principal', onclick: acciones.publicar }, 'Publicar') as HTMLButtonElement;
  const el = h('div', { class: 'micms-barra' }, avisos, estado, h('div', { class: 'micms-controles' }, deshacer, publicar));
  const actualizar = () => {
    const c = cambiados(p);
    estado.textContent = p.publicando
      ? 'Publicando…'
      : c.length
        ? `Cambios sin publicar en ${c.map((f) => p.E.ficheros[f].esquema.etiqueta ?? f).join(', ')}`
        : 'Todo publicado';
    publicar.disabled = deshacer.disabled = p.publicando || !c.length;
  };
  return { el, actualizar };
}
