// Estado del panel en el navegador y contexto que reciben los componentes.
// Un solo objeto con todo lo que cambia; los componentes lo leen y avisan con `cambio()` cuando lo modifican.
import { clave, igual, type Datos } from '../comun/datos.ts';
import { idiomasDe } from '../comun/idiomas.ts';
import { esquemaEn, etiquetaDe, type Esquema, type Ruta } from '../comun/esquema.ts';
import type { Api } from './api.ts';
import type { Foto } from './fotos.ts';

export type Fichero = { esquema: Esquema; datos: Datos };
/** Lo que devuelve GET …/api/estado. */
export type Contenido = { commit: string; ficheros: Record<string, Fichero>; imagenes: string[]; marcadores: Record<string, string>; sitio: string | null };
export type ErrorCampo = { fichero?: string; ruta?: Ruta; mensaje: string };
export type Aviso = { texto: string; tipo: 'ok' | 'err' | 'info'; enlace?: boolean } | null;

/** Pestaña «Instalación» (no puede chocar con un fichero: lleva «:»). */
export const INSTALACION = 'micms:instalacion';

export type Panel = {
  E: Contenido;
  /** Datos tal como están publicados, para saber qué ha cambiado. */
  original: Record<string, Datos>;
  /** Fotos preparadas en el navegador que aún no se han subido (nombre → foto). */
  subidas: Map<string, Foto>;
  /** Campos de descripción que hay que revisar porque su foto acaba de cambiar. */
  revisar: Set<string>;
  errores: ErrorCampo[];
  publicando: boolean;
  aviso: Aviso;
  /** ¿La web se vuelve a publicar sola al guardar en GitHub? null: no se sabe. */
  autoPublica: boolean | null;
  /** Idiomas de los textos (el primero es el principal). Vacío si la web tiene uno solo. */
  idiomas: string[];
  /** Idioma que se está escribiendo. */
  idioma: string;
  // Navegación
  pestana: string;
  /** Sección visible de cada fichero. */
  seccion: Record<string, string>;
  /** Página visible de cada lista (por clave de campo). */
  paginas: Map<string, number>;
  /** Tarjetas abiertas de las listas (por clave de campo). */
  abiertos: Set<string>;
  /** `id` del elemento que debe recibir el foco tras el próximo repintado. */
  foco: string | null;
};

export function crearPanel(): Panel {
  return {
    E: { commit: '', ficheros: {}, imagenes: [], marcadores: {}, sitio: null },
    original: {},
    subidas: new Map(),
    revisar: new Set(),
    errores: [],
    publicando: false,
    aviso: null,
    autoPublica: null,
    idiomas: [],
    idioma: '',
    pestana: '',
    seccion: {},
    paginas: new Map(),
    abiertos: new Set(),
    foco: null,
  };
}

/** Carga un contenido nuevo del servidor (al abrir o tras publicar). */
export function cargarContenido(p: Panel, E: Contenido) {
  p.E = E;
  p.original = structuredClone(Object.fromEntries(Object.entries(E.ficheros).map(([f, x]) => [f, x.datos])));
  p.subidas.clear();
  p.errores = [];
  p.idiomas = Object.values(E.ficheros).map((x) => idiomasDe(x.esquema)).find((i) => i.length) ?? [];
  if (!p.idiomas.includes(p.idioma)) p.idioma = p.idiomas[0] ?? '';
  if (!p.pestana || (p.pestana !== INSTALACION && !E.ficheros[p.pestana])) p.pestana = Object.keys(E.ficheros)[0] ?? INSTALACION;
}

export const datosDe = (p: Panel, f: string) => p.E.ficheros[f].datos;

/** Ficheros con cambios sin publicar. */
export const cambiados = (p: Panel) => Object.keys(p.E.ficheros).filter((f) => !igual(p.E.ficheros[f].datos, p.original[f]));

/** ¿Han cambiado estas claves de primer nivel del fichero? */
export const cambiadoEn = (p: Panel, f: string, claves: string[]) => claves.some((k) => !igual(p.E.ficheros[f].datos[k], p.original[f]?.[k]));

/** Nombre de un campo para los avisos: «Entradilla», «Preguntas frecuentes». */
export function nombreDe(p: Panel, f: string, ruta: Ruta) {
  const n = p.E.ficheros[f] && esquemaEn(p.E.ficheros[f].esquema, ruta);
  return n ? etiquetaDe(n, ruta) : ruta.join('.');
}

/** Errores del servidor de un campo concreto. */
export const erroresDe = (p: Panel, f: string, ruta: Ruta) => p.errores.filter((e) => e.fichero === f && e.ruta && clave(f, e.ruta) === clave(f, ruta));

/** ¿Hay algún error dentro de esta ruta (ella o sus hijos)? */
export const hayErrorDentro = (p: Panel, f: string, ruta: Ruta) =>
  p.errores.some((e) => e.fichero === f && e.ruta && e.ruta.length >= ruta.length && ruta.every((k, i) => String(e.ruta![i]) === String(k)));

/** Lo que reciben los componentes de campo. */
export type Ctx = {
  p: Panel;
  api: Api;
  /** Tras cada cambio. `repintar`: si cambia la estructura (listas, fotos, casillas que muestran campos). */
  cambio: (repintar?: boolean) => void;
  /** Registra una vista previa que se refresca en cada cambio (Google, titulares). */
  previsualizar: (refrescar: () => void) => void;
  /** Pinta un campo cualquiera (lo usan los grupos y las listas para sus hijos). */
  campo: (f: string, esq: Esquema, ruta: Ruta, o?: { sinTitulo?: boolean; opcional?: boolean }) => HTMLElement;
};
