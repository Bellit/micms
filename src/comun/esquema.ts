// Lectura de los esquemas JSON (los genera Zod con z.toJSONSchema). Lo usan el panel y el servidor.
// Metadatos propios en cada nodo (los pone `.meta()` en esquemas.ts de la web):
//   etiqueta, ayuda, tipo ('linea' | 'parrafo' | 'titular' | 'email' | 'telefono' | 'url' | 'imagen'),
//   imagen { proporcion, minAncho, transparente }, google { titulo, descripcion } (plantillas con {campo}),
//   opciones { valor: 'Texto' } (para z.enum), ocultarSi 'campoHermano'.
import { humano } from './texto.ts';

export type Esquema = {
  type?: string | string[];
  properties?: Record<string, Esquema>;
  required?: string[];
  items?: Esquema;
  anyOf?: Esquema[];
  const?: unknown;
  enum?: unknown[];
  opciones?: Record<string, string>;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  format?: string;
  etiqueta?: string;
  ayuda?: string;
  tipo?: string;
  imagen?: { proporcion?: number; minAncho?: number; transparente?: boolean };
  google?: { titulo?: string; descripcion?: string };
  ocultarSi?: string;
  anulable?: boolean;
  vacioPermitido?: boolean;
  /** Idiomas del texto (el primero es el principal). Lo pone `traducible` de micms/web. */
  traducible?: string[];
  /** Sección de una página: cómo se puede mover y ocultar. */
  seccion?: 'fija' | 'obligatoria' | 'libre';
  [k: string]: unknown;
};

export type Ruta = (string | number)[];

const META = ['etiqueta', 'ayuda', 'tipo', 'imagen', 'google', 'opciones', 'traducible', 'seccion', 'ocultarSi'] as const;

/** Copia los metadatos del padre que el hijo no tenga (Zod los deja en el nodo exterior de .nullable() y uniones). */
const conMeta = (hijo: Esquema, padre: Esquema): Esquema => {
  const r = { ...hijo };
  for (const k of META) if (padre[k] !== undefined && r[k] === undefined) (r as Record<string, unknown>)[k] = padre[k];
  return r;
};

/**
 * Simplifica las uniones que generan los esquemas habituales:
 *   T | null           → { ...T, anulable: true }
 *   texto | ''         → texto que admite quedar vacío
 */
export function normalizar(e: Esquema): Esquema & { anulable?: boolean; vacioPermitido?: boolean } {
  if (!e.anyOf) return e;
  // Texto traducible (texto | texto por idioma): para el panel es un texto, marcado con sus idiomas.
  if (e.traducible) return conMeta(normalizar(e.anyOf[0]), e);
  const opciones = e.anyOf.filter((o) => o.type !== 'null');
  const anulable = opciones.length < e.anyOf.length;
  const vacio = opciones.some((o) => o.const === '');
  const resto = opciones.filter((o) => o.const !== '');
  if (resto.length === 1) return { ...conMeta(normalizar(resto[0]), e), ...(anulable && { anulable }), ...(vacio && { vacioPermitido: true }) };
  return e; // unión que no sabemos pintar: el panel la muestra como JSON
}

export const tipoDe = (e: Esquema) => (Array.isArray(e.type) ? e.type.find((t) => t !== 'null') : e.type);

/** Recorre los datos siguiendo el esquema y llama a `visita` en cada campo de tipo imagen. */
export function recorrerImagenes(e: Esquema, valor: unknown, visita: (archivo: string, ruta: Ruta) => void, ruta: Ruta = []) {
  const n = normalizar(e);
  if (valor === null || valor === undefined) return;
  const t = tipoDe(n);
  if (t === 'object' && n.properties && typeof valor === 'object')
    for (const [k, sub] of Object.entries(n.properties)) recorrerImagenes(sub, (valor as Record<string, unknown>)[k], visita, [...ruta, k]);
  else if (t === 'array' && n.items && Array.isArray(valor)) valor.forEach((v, i) => recorrerImagenes(n.items!, v, visita, [...ruta, i]));
  else if (t === 'string' && n.tipo === 'imagen' && typeof valor === 'string' && valor) visita(valor, ruta);
}

/** Valor vacío para un elemento nuevo de una lista. */
export function vacio(e: Esquema): unknown {
  const n = normalizar(e);
  if (n.anulable) return null;
  switch (tipoDe(n)) {
    case 'object':
      return Object.fromEntries((n.required ?? []).map((k) => [k, vacio(n.properties![k])]));
    case 'array':
      return Array.from({ length: n.minItems ?? 0 }, () => vacio(n.items!));
    case 'number':
    case 'integer':
      return n.minimum ?? 0;
    case 'boolean':
      return false;
    default:
      return '';
  }
}

/** Patrón de los nombres de las fotos (el mismo que en esquemas.ts de la Plantilla). */
export const NOMBRE_FOTO = /^[a-z0-9-]+\.(jpe?g|png|webp|avif)$/;

export const TIPO_FOTO: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif' };

/** Nombre de un campo para el cliente: su etiqueta, o el número del elemento, o la clave legible. */
export function etiquetaDe(n: Esquema, ruta: Ruta) {
  const ultimo = ruta[ruta.length - 1];
  return n.etiqueta ?? (typeof ultimo === 'number' ? `${ultimo + 1}` : humano(String(ultimo ?? '')));
}

/** Esquema (normalizado) del campo en una ruta, o undefined si la ruta no existe en el esquema. */
export function esquemaEn(raiz: Esquema, ruta: Ruta): Esquema | undefined {
  let n: Esquema | undefined = normalizar(raiz);
  for (const k of ruta) {
    if (!n) return undefined;
    if (n.traducible?.includes(String(k))) continue; // …titulo.ca: el mismo campo, en catalán
    n = typeof k === 'number' ? n.items && normalizar(n.items) : n.properties?.[k] && normalizar(n.properties[k]);
  }
  return n;
}

/** ¿Es un objeto o una lista (algo que el panel muestra como bloque)? */
export const esBloque = (e: Esquema) => ['object', 'array'].includes(tipoDe(normalizar(e)) ?? '');
