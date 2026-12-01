// Índice de los campos editables de un fichero, para el buscador del panel («¿Qué quieres cambiar?»).
// Sigue las mismas reglas que el formulario: no entra en bloques opcionales desactivados ni en campos ocultos.
import { etiquetaDe, normalizar, tipoDe, type Esquema, type Ruta } from './esquema.ts';
import type { Datos } from './datos.ts';
import { normalizarBusqueda } from './texto.ts';

export type Entrada = {
  fichero: string;
  ruta: Ruta;
  etiqueta: string;
  /** Nombres de los bloques que la contienen, de fuera a dentro (sin el fichero). */
  camino: string[];
  /** Valor actual como texto (para mostrarlo y buscar en él). */
  valor: string;
};

export function indexar(fichero: string, esquema: Esquema, datos: unknown): Entrada[] {
  const out: Entrada[] = [];
  const visitar = (e: Esquema, ruta: Ruta, camino: string[], valor: unknown) => {
    const n = normalizar(e);
    const etiqueta = etiquetaDe(n, ruta);
    if (n.anulable && (valor === null || valor === undefined)) {
      if (ruta.length) out.push({ fichero, ruta, etiqueta, camino, valor: '(desactivado)' });
      return;
    }
    const t = tipoDe(n);
    if (t === 'object' && n.properties) {
      // Un elemento de una lista se nombra con su número: «Pregunta 2».
      const ultimo = ruta[ruta.length - 1];
      const nombre = typeof ultimo === 'number' && n.etiqueta ? `${n.etiqueta} ${ultimo + 1}` : etiqueta;
      const dentro = ruta.length ? [...camino, nombre] : camino;
      const v = (valor ?? {}) as Datos;
      for (const [k, sub] of Object.entries(n.properties)) {
        const oculto = normalizar(sub).ocultarSi;
        if (oculto && v[oculto]) continue;
        visitar(sub, [...ruta, k], dentro, v[k]);
      }
    } else if (t === 'array' && n.items) {
      const item = normalizar(n.items);
      const lista = Array.isArray(valor) ? valor : [];
      if (['number', 'integer'].includes(tipoDe(item) ?? '')) {
        out.push({ fichero, ruta, etiqueta, camino, valor: lista.join('; ') });
        return;
      }
      lista.forEach((v, i) => visitar(n.items!, [...ruta, i], [...camino, etiqueta], v));
    } else {
      const texto = valor === undefined || valor === null ? '' : typeof valor === 'boolean' ? (valor ? 'sí' : 'no') : String(valor);
      out.push({ fichero, ruta, etiqueta, camino, valor: texto });
    }
  };
  visitar(esquema, [], [], datos);
  return out;
}

/** Entradas que contienen todas las palabras de la consulta, primero las que coinciden en el nombre. */
export function buscar(entradas: Entrada[], consulta: string): Entrada[] {
  const palabras = normalizarBusqueda(consulta).split(/\s+/).filter((p) => p.length > 1);
  if (!palabras.length) return [];
  const puntuadas: { e: Entrada; p: number }[] = [];
  for (const e of entradas) {
    const nombre = normalizarBusqueda([...e.camino, e.etiqueta].join(' '));
    const valor = normalizarBusqueda(e.valor);
    if (!palabras.every((p) => nombre.includes(p) || valor.includes(p))) continue;
    const enNombre = palabras.filter((p) => nombre.includes(p)).length;
    const enEtiqueta = palabras.filter((p) => normalizarBusqueda(e.etiqueta).includes(p)).length;
    puntuadas.push({ e, p: enEtiqueta * 3 + enNombre * 2 + (palabras.length - enNombre) });
  }
  return puntuadas.sort((a, b) => b.p - a.p).map((x) => x.e);
}

