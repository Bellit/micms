// Llevar al cliente a un campo concreto: pestaña, sección, página de cada lista y tarjeta abierta.
// Lo usan el buscador y los errores al publicar.
import { clave } from '../comun/datos.ts';
import { esquemaEn, type Ruta } from '../comun/esquema.ts';
import { paginaDe, tamPagina } from '../comun/paginas.ts';
import { seccionDe, seccionesDe } from '../comun/secciones.ts';
import { idDe } from '../comun/texto.ts';
import type { Panel } from './estado.ts';

/** Prepara la navegación hasta el campo y devuelve el `id` al que hay que llevar el foco tras repintar. */
export function irA(p: Panel, f: string, ruta: Ruta) {
  const esquema = p.E.ficheros[f]?.esquema;
  if (!esquema) return null;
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
