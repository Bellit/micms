// Llevar al cliente a un campo concreto: pestaña, sección, página de cada lista y tarjeta abierta.
// Lo usan el buscador y los errores al publicar.
import { clave } from '../comun/datos.ts';
import { esquemaEn, type Esquema, type Ruta } from '../comun/esquema.ts';
import { paginaDe, tamPagina } from '../comun/paginas.ts';
import { seccionDe, seccionesDe } from '../comun/secciones.ts';
import { idDe } from '../comun/texto.ts';
import type { Panel } from './estado.ts';

/** Separa el idioma del final de una ruta: ['titulo', 'ca'] → { ruta: ['titulo'], idioma: 'ca' }. */
export function sinIdioma(esquema: Esquema, ruta: Ruta): { ruta: Ruta; idioma?: string } {
  const ultimo = ruta[ruta.length - 1];
  const n = typeof ultimo === 'string' ? esquemaEn(esquema, ruta.slice(0, -1)) : undefined;
  return n?.traducible?.includes(String(ultimo)) ? { ruta: ruta.slice(0, -1), idioma: String(ultimo) } : { ruta };
}

/** Prepara la navegación hasta el campo y devuelve el `id` al que hay que llevar el foco tras repintar. */
export function irA(p: Panel, f: string, rutaPedida: Ruta, idioma?: string) {
  const esquema = p.E.ficheros[f]?.esquema;
  if (!esquema) return null;
  // Un error en un texto traducible trae el idioma al final (titulo.ca): se abre ese idioma.
  const { ruta, idioma: suyo } = sinIdioma(esquema, rutaPedida);
  const destino = suyo ?? idioma;
  if (destino && p.idiomas?.includes(destino)) p.idioma = destino;
  p.pestana = f;
  const s = seccionDe(seccionesDe(esquema), ruta);
  if (s) p.seccion[f] = s;
  // Por cada lista del camino: su página y la tarjeta abierta.
  ruta.forEach((k, i) => {
    if (typeof k !== 'number') return;
    const rutaLista = ruta.slice(0, i);
    const lista = esquemaEn(esquema, rutaLista);
    if (!lista) return;
    p.paginas.set(clave(f, rutaLista), paginaDe(k, tamPagina(lista)));
    p.abiertos.add(clave(f, ruta.slice(0, i + 1)));
  });
  // El control del campo, o el primero que haya dentro (grupos y listas).
  return `${idDe(clave(f, ruta))}*`;
}
