// Guarda en el navegador (localStorage) los cambios sin publicar y, al volver a abrir el panel, ofrece recuperarlos.
// Se guarda medio segundo después del último cambio; se borra al publicar o al deshacer.
import { crearBorrador, leerBorrador, recuperable, type Borrador } from '../comun/borrador.ts';
import type { Datos } from '../comun/datos.ts';
import { h } from './dom.ts';
import { textoChoques } from './fusion.ts';
import type { Panel } from './estado.ts';

export function crearGuardado(p: Panel, { aplicar }: { aplicar: () => void }) {
  // Una clave por panel: dos webs en el mismo dominio (o con `base`) no se mezclan.
  const CLAVE = `micms:borrador:${location.pathname.replace(/\/+$/, '')}`;
  const el = h('div', { class: 'micms-borrador' });
  let pendiente: Borrador | null = null;
  let temporizador: ReturnType<typeof setTimeout> | undefined;

  const leer = () => {
    try {
      return localStorage.getItem(CLAVE);
    } catch {
      return null; // modo privado o almacenamiento bloqueado: sin borrador
    }
  };
  const escribir = (b: Borrador | null) => {
    try {
      if (b) localStorage.setItem(CLAVE, JSON.stringify(b));
      else localStorage.removeItem(CLAVE);
    } catch {
      /* lleno o bloqueado: se sigue sin borrador */
    }
  };

  const actuales = () => Object.fromEntries(Object.entries(p.E.ficheros).map(([f, x]) => [f, x.datos])) as Record<string, Datos>;

  /** Tras cada cambio. Mientras se ofrece recuperar un borrador, no se toca el guardado. */
  function guardar() {
    if (pendiente) return;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => escribir(crearBorrador(p.E.commit, actuales(), p.original, [...p.subidas.keys()], Date.now())), 500);
  }

  /** Al cargar el contenido: si hay un borrador con cambios, ofrece recuperarlo. */
  function comprobar() {
    const b = leerBorrador(leer(), Date.now());
    const { datos, choques } = b ? recuperable(b, p.original) : { datos: {}, choques: [] };
    if (!b || !Object.keys(datos).length) {
      pendiente = null;
      el.replaceChildren();
      return;
    }
    pendiente = b;
    const cuando = new Date(b.guardado).toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' });
    const notas = [
      b.commit !== p.E.commit && `Desde entonces se ha publicado otra versión: se recuperan solo los campos que cambiaste, encima de lo publicado.${textoChoques(p, choques)}`,
      b.fotos.length && 'Las fotos nuevas no se guardan: tendrás que volver a elegirlas.',
    ].filter(Boolean);
    const recuperar = () => {
      for (const [f, d] of Object.entries(datos)) p.E.ficheros[f].datos = structuredClone(d);
      cerrar();
      aplicar();
    };
    const descartar = () => {
      escribir(null);
      cerrar();
    };
    el.replaceChildren(
      h(
        'div',
        { class: 'micms-aviso info', role: 'status' },
        h('p', {}, h('strong', {}, 'Tienes cambios sin publicar'), ` del ${cuando}, guardados en este navegador.`),
        ...notas.map((t) => h('p', { class: 'micms-ayuda-campo' }, String(t))),
        h(
          'div',
          { class: 'micms-fila-botones' },
          h('button', { type: 'button', id: 'micms-recuperar', class: 'micms-btn principal', onclick: recuperar }, 'Recuperar'),
          h('button', { type: 'button', class: 'micms-btn', onclick: descartar }, 'Descartar'),
        ),
      ),
    );
  }

  function cerrar() {
    pendiente = null;
    el.replaceChildren();
    guardar();
  }

  return { el, guardar, comprobar };
}
