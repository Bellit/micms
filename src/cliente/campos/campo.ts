// Elige el componente de cada campo según su esquema. Para añadir un tipo nuevo, se crea su módulo
// en esta carpeta y se añade aquí.
import { etiquetaDe, normalizar, tipoDe, type Esquema, type Ruta } from '../../comun/esquema.ts';
import { h } from '../dom.ts';
import type { Ctx } from '../estado.ts';
import { foto } from './foto.ts';
import { anulable, grupo } from './grupo.ts';
import { lista } from './lista.ts';
import { desplegable, numero, siNo } from './simples.ts';
import { texto } from './texto.ts';

export function campo(ctx: Ctx, f: string, esq: Esquema, ruta: Ruta, o: { sinTitulo?: boolean; opcional?: boolean } = {}): HTMLElement {
  const n = normalizar(esq);
  if (n.anulable) return anulable(ctx, f, n, ruta);
  const opcional = Boolean(o.opcional);
  switch (tipoDe(n)) {
    case 'object':
      return grupo(ctx, f, n, ruta, Boolean(o.sinTitulo));
    case 'array':
      return lista(ctx, f, n, ruta, Boolean(o.sinTitulo));
    case 'boolean':
      return siNo(ctx, f, n, ruta, opcional);
    case 'number':
    case 'integer':
      return numero(ctx, f, n, ruta, opcional);
    case 'string':
      if (Array.isArray(n.enum)) return desplegable(ctx, f, n, ruta);
      if (n.tipo === 'imagen') return foto(ctx, f, n, ruta);
      return texto(ctx, f, n, ruta, opcional || Boolean(n.vacioPermitido));
    default:
      return h('p', { class: 'micms-ayuda-campo' }, `«${etiquetaDe(n, ruta)}» no se puede editar desde aquí.`);
  }
}
