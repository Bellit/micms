import type { z as Z } from 'astro/zod';

/** Texto por idioma: { es: 'Hola', ca: 'Hola' }. */
export interface TextoPorIdioma {
  [idioma: string]: string | undefined;
}
export type TextoTraducible = string | TextoPorIdioma;

/** El mismo tipo, con cada texto traducible convertido en texto. */
export type Traducido<T> = T extends string | number | boolean | null | undefined
  ? T
  : T extends readonly (infer U)[]
    ? Traducido<U>[]
    : T extends object
      ? string extends keyof T
        ? string
        : { [K in keyof T]: Traducido<T[K]> }
      : T;

export type ModoSeccion = 'fija' | 'obligatoria' | 'libre';
export type SeccionesGuardadas = { orden: string[]; ocultas: string[] };

export function traducible(z: typeof Z, idiomas: readonly string[]): (texto: Z.ZodType<string>) => Z.ZodType<TextoTraducible>;
export function ordenSecciones(z: typeof Z): Z.ZodDefault<Z.ZodObject<{ orden: Z.ZodDefault<Z.ZodArray<Z.ZodString>>; ocultas: Z.ZodDefault<Z.ZodArray<Z.ZodString>> }>>;
export function repartirSecciones(modos: Record<string, ModoSeccion>, guardado?: Partial<SeccionesGuardadas> | null): { orden: string[]; movibles: string[]; ocultas: string[] };
export function seccionesVisibles<T extends object>(esquema: { shape: Record<string, unknown> }, datos: T): Extract<keyof T, string>[];
export function traducir<T>(datos: T, idioma: string, idiomas: readonly string[]): Traducido<T>;
