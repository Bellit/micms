// Leer y escribir dentro de los datos de un fichero siguiendo una ruta (['hero', 'franjas', 0]).
import type { Ruta } from './esquema.ts';

export type Datos = Record<string | number, unknown>;

/** Valor en una ruta, o undefined si no existe. */
export function obtener(obj: unknown, ruta: Ruta): unknown {
  return ruta.reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Datos)[k] : undefined), obj);
}

/** Pone un valor en una ruta (el padre tiene que existir). `undefined` borra la clave. */
export function poner(obj: Datos, ruta: Ruta, valor: unknown) {
  const padre = obtener(obj, ruta.slice(0, -1)) as Datos | undefined;
  if (!padre || typeof padre !== 'object') return;
  const k = ruta[ruta.length - 1];
  if (valor === undefined) delete padre[k];
  else padre[k] = valor;
}

/** Clave única de un campo: «portada.json:hero.franjas.0». */
export const clave = (fichero: string, ruta: Ruta) => `${fichero}:${ruta.join('.')}`;

export const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Saca el elemento `desde` y lo pone en la posición `hasta` (al arrastrar). Devuelve una copia. */
export function moverA<T>(lista: T[], desde: number, hasta: number): T[] {
  const l = lista.slice();
  if (desde < 0 || desde >= l.length) return l;
  const [x] = l.splice(desde, 1);
  l.splice(Math.max(0, Math.min(hasta, l.length)), 0, x);
  return l;
}

/** Intercambia dos elementos de una lista (devuelve una copia). */
export function mover<T>(lista: T[], i: number, j: number): T[] {
  if (i < 0 || j < 0 || i >= lista.length || j >= lista.length) return lista.slice();
  const l = lista.slice();
  [l[i], l[j]] = [l[j], l[i]];
  return l;
}
