// Pestañas: una por fichero y «Instalación». Punto si tiene cambios sin publicar, número si tiene errores.
// Teclado como en WAI-ARIA: flechas izquierda y derecha, Inicio y Fin.
import { h } from '../dom.ts';
import { cambiados, INSTALACION, type Panel } from '../estado.ts';

export function pestanas(p: Panel, elegir: (pestana: string) => void) {
  const conCambios = new Set(cambiados(p));
  const ids = [...Object.keys(p.E.ficheros), INSTALACION];
  const botones = ids.map((f) => {
    const sistema = f === INSTALACION;
    const nErr = sistema ? 0 : p.errores.filter((e) => e.fichero === f).length;
    const activa = f === p.pestana;
    return h(
      'button',
      {
        type: 'button',
        role: 'tab',
        id: `micms-pestana-${ids.indexOf(f)}`,
        class: sistema ? 'micms-pestana-sistema' : undefined,
        'aria-selected': String(activa),
        'aria-controls': 'micms-ficha',
        tabindex: activa ? 0 : -1,
        onclick: () => elegir(f),
      },
      sistema ? 'Instalación' : (p.E.ficheros[f].esquema.etiqueta ?? f),
      sistema ? null : h('span', { class: 'micms-punto', title: 'Cambios sin publicar', hidden: !conCambios.has(f) }, h('span', { class: 'micms-oculto-lector' }, ' (con cambios sin publicar)')),
      nErr ? h('span', { class: 'micms-num', title: `${nErr} con error` }, String(nErr)) : null,
    );
  });
  const lista = h('div', { class: 'micms-pestanas', role: 'tablist', 'aria-label': 'Partes de la web' }, ...botones);
  lista.addEventListener('keydown', (e) => {
    const i = ids.indexOf(p.pestana);
    const destino = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ids.length - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    const j = (destino + ids.length) % ids.length;
    p.foco = `micms-pestana-${j}`;
    elegir(ids[j]);
  });
  return lista;
}
