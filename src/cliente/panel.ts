// Panel del gestor en el navegador: une las piezas.
//   estado.ts      estado del panel           api.ts         llamadas al servidor
//   campos/        un componente por tipo de campo (campo.ts elige cuál)
//   vistas/        cabecera, buscador, pestañas, ficha (secciones), Google, avisos, barra, paginador
//   navegacion.ts  llevar a un campo          publicacion.ts publicar y esperar a que esté en línea
//   instalacion.ts pestaña «Instalación»       borrador.ts    guardar los cambios en el navegador
// Nada se guarda hasta «Publicar», que manda todo junto al servidor (un solo commit en GitHub).
import { crearApi } from './api.ts';
import { crearGuardado } from './borrador.ts';
import { campo } from './campos/campo.ts';
import { h } from './dom.ts';
import { cambiadoEn, cambiados, cargarContenido, crearPanel, INSTALACION, type Ctx } from './estado.ts';
import { pintarInstalacion } from './instalacion.ts';
import { irA } from './navegacion.ts';
import { crearPublicacion } from './publicacion.ts';
import { ayuda } from './vistas/ayuda.ts';
import { pintarAvisos } from './vistas/avisos.ts';
import { crearBarra } from './vistas/barra.ts';
import { crearBuscador } from './vistas/buscador.ts';
import { ficha } from './vistas/ficha.ts';
import { selectorIdioma } from './vistas/idiomas.ts';
import { pestanas } from './vistas/pestanas.ts';

const ENFOCABLE = 'input:not([type=hidden]), textarea, select, button, [tabindex]';

export async function iniciar(raiz: HTMLElement) {
  const api = crearApi(raiz.dataset.api!, raiz.dataset.version!);
  const urlWeb = raiz.dataset.web ?? '/';
  const p = crearPanel();
  const previas: (() => void)[] = [];

  // Huecos de la pantalla: cada uno se repinta por su cuenta.
  const huecoAvisos = h('div', { class: 'micms-avisos', 'aria-live': 'polite' });
  const huecoPestanas = h('div');
  const huecoFicha = h('div', { id: 'micms-ficha', role: 'tabpanel' });
  const barra = crearBarra(p, huecoAvisos, { deshacer, publicar: () => publicacion.publicar() });
  let montado = false;
  let instalacionVisible = false;

  const ctx: Ctx = {
    p,
    api,
    cambio,
    previsualizar: (fn) => {
      previas.push(fn);
      fn();
    },
    campo: (f, esq, ruta, o) => campo(ctx, f, esq, ruta, o),
  };

  const guardado = crearGuardado(p, { aplicar: () => cambio(true) });
  const publicacion = crearPublicacion(p, api, { repintar: () => cambio(true), avisar, recargar: cargar });

  // ── Pintado ──

  function montar() {
    raiz.replaceChildren(
      h('div', { class: 'micms-cabecera' }, h('h1', {}, 'Contenido de la web'), ayuda(p), crearBuscador(p, irACampo)),
      guardado.el,
      huecoPestanas,
      huecoFicha,
      barra.el,
    );
    montado = true;
  }

  function pintar() {
    previas.length = 0;
    huecoPestanas.replaceChildren(pestanas(p, elegirPestana));
    const activa = huecoPestanas.querySelector('[aria-selected="true"]');
    if (activa) huecoFicha.setAttribute('aria-labelledby', activa.id);
    if (p.pestana === INSTALACION) {
      // Se comprueba al abrir la pestaña, no en cada repintado.
      if (!instalacionVisible) pintarInstalacion(huecoFicha, { api: api.url, version: api.version });
      instalacionVisible = true;
    } else {
      instalacionVisible = false;
      huecoFicha.replaceChildren(...[selectorIdioma(ctx, p.pestana), ficha(ctx, p.pestana)].filter((x) => x !== null));
    }
    avisar();
  }

  function avisar() {
    pintarAvisos(huecoAvisos, p, urlWeb, () => {
      p.aviso = null;
      p.errores = p.errores.filter((e) => e.ruta?.length);
      avisar();
    });
    barra.actualizar();
  }

  /** Lleva el foco a `p.foco` y lo muestra si queda fuera de la vista; si no, se lo devuelve a quien lo tenía, sin mover la página. */
  function restaurarFoco(anterior: string | null) {
    const llevar = p.foco !== null;
    const objetivo = p.foco ?? anterior;
    p.foco = null;
    if (!objetivo) return;
    let el: HTMLElement | null;
    if (objetivo.endsWith('*')) {
      // Un campo: su control, o el primer control de dentro (grupos, listas, elementos nuevos).
      const base = objetivo.slice(0, -1);
      const caja = document.getElementById(base);
      el = (caja?.matches(ENFOCABLE) && !caja.matches('[tabindex="-1"]') ? caja : null) ?? caja?.querySelector<HTMLElement>(ENFOCABLE) ?? raiz.querySelector<HTMLElement>(`[id^="${base}_1a"]`) /* «_1a» es el «.» codificado por idDe */ ?? caja;
    } else el = document.getElementById(objetivo);
    if (!el) return;
    el.focus({ preventScroll: true });
    if (!llevar) return;
    const r = el.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight - barra.el.offsetHeight - 16) el.scrollIntoView({ block: 'center' });
  }

  /** Tras cada cambio. `repintar`: si cambia la estructura (listas, fotos, casillas que muestran campos, navegación). */
  function cambio(repintar = false) {
    guardado.guardar();
    if (repintar) {
      const anterior = document.activeElement && raiz.contains(document.activeElement) ? document.activeElement.id || null : null;
      const y = window.scrollY;
      pintar();
      window.scrollTo({ top: y, behavior: 'instant' }); // aunque la web tenga `scroll-behavior: smooth`
      restaurarFoco(anterior);
      return;
    }
    previas.forEach((fn) => fn());
    barra.actualizar();
    actualizarPuntos();
  }

  /** Puntos de «cambios sin publicar» en pestañas e índice, sin repintar (para no quitar el foco). */
  function actualizarPuntos() {
    const conCambios = new Set(cambiados(p));
    huecoPestanas.querySelectorAll<HTMLElement>('[role=tab]').forEach((b, i) => {
      const f = Object.keys(p.E.ficheros)[i];
      if (f) b.querySelector('.micms-punto')?.toggleAttribute('hidden', !conCambios.has(f));
    });
    huecoFicha.querySelectorAll<HTMLElement>('.micms-indice button[data-claves]').forEach((b) => {
      b.querySelector('.micms-punto')?.toggleAttribute('hidden', !cambiadoEn(p, p.pestana, b.dataset.claves!.split(',')));
    });
  }

  function elegirPestana(f: string) {
    p.pestana = f;
    p.foco ??= `micms-pestana-${[...Object.keys(p.E.ficheros), INSTALACION].indexOf(f)}`;
    cambio(true);
  }

  function irACampo(f: string, ruta: (string | number)[], idioma?: string) {
    p.foco = irA(p, f, ruta, idioma);
    cambio(true);
  }

  function deshacer() {
    if (!confirm('¿Deshacer todos los cambios que no has publicado?')) return;
    for (const f of Object.keys(p.E.ficheros)) p.E.ficheros[f].datos = structuredClone(p.original[f]);
    p.subidas.clear();
    p.revisar.clear();
    p.errores = [];
    p.aviso = null;
    cambio(true);
  }

  // ── Carga ──

  async function cargar() {
    if (!montado) raiz.replaceChildren(h('p', { class: 'micms-cargando' }, 'Cargando el contenido…'));
    const r = await api.estado();
    if (!r.ok) {
      if (r.sesion === false) return location.reload();
      return fatal(r.mensaje);
    }
    cargarContenido(p, r.E);
    const primera = !montado;
    if (!montado) montar();
    // Al abrir el panel (no tras publicar): ¿quedó un borrador sin publicar?
    if (primera) guardado.comprobar();
    cambio(true);
  }

  function fatal(texto: string) {
    montado = false;
    raiz.replaceChildren(
      h('p', { class: 'micms-aviso err', role: 'alert' }, texto),
      h(
        'div',
        { class: 'micms-fila-botones' },
        h('button', { class: 'micms-btn', type: 'button', onclick: cargar }, 'Reintentar'),
        h('button', { class: 'micms-btn', type: 'button', onclick: instalacionSola }, 'Comprobar la instalación'),
      ),
    );
  }

  /** Solo la pestaña «Instalación», cuando el contenido no carga. */
  function instalacionSola() {
    const cont = h('div', { class: 'micms-ficha' });
    raiz.replaceChildren(h('div', { class: 'micms-cabecera' }, h('h1', {}, 'Instalación del gestor')), cont, h('button', { class: 'micms-btn', type: 'button', onclick: cargar }, 'Volver al contenido'));
    pintarInstalacion(cont, { api: api.url, version: api.version });
  }

  window.addEventListener('beforeunload', (e) => {
    if (montado && cambiados(p).length) e.preventDefault();
  });

  await cargar();
  // ¿La web se compila sola desde GitHub? Si la versión publicada no sabe de qué commit sale, se publica a mano.
  const v = await api.version();
  p.autoPublica = v === undefined ? null : v !== null;
  if (p.autoPublica === false && !p.aviso && montado) {
    p.aviso = { texto: 'Aviso: esta web no se publica sola desde GitHub. Los cambios se guardarán y se verán cuando se vuelva a publicar.', tipo: 'info' };
    avisar();
  }
}
