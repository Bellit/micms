// Cómo se verá en Google (si el esquema del fichero lo pide con `google` en la raíz).
import { normalizar } from '../../comun/esquema.ts';
import { textoVisible } from '../../comun/idiomas.ts';
import { h } from '../dom.ts';
import { datosDe, type Ctx } from '../estado.ts';

export function vistaGoogle(ctx: Ctx, f: string) {
  const g = normalizar(ctx.p.E.ficheros[f].esquema).google;
  if (!g) return null;
  const rellenar = (s = '') => s.replace(/\{(\w+)\}/g, (_, k) => textoVisible(datosDe(ctx.p, f)[k], ctx.p.idiomas, ctx.p.idioma));
  const titulo = h('p', { class: 'micms-g-titulo' });
  const desc = h('p', { class: 'micms-g-desc' });
  const notas = h('p', { class: 'micms-ayuda-campo' });
  ctx.previsualizar(() => {
    const [t, d] = [rellenar(g.titulo), rellenar(g.descripcion)];
    titulo.textContent = t.length > 60 ? `${t.slice(0, 58)}…` : t;
    desc.textContent = d.length > 160 ? `${d.slice(0, 157)}…` : d;
    const avisos = [
      t.length > 60 && `el título tiene ${t.length} caracteres y Google corta hacia los 60`,
      d.length < 70 && 'la descripción es corta',
      d.length > 160 && `la descripción tiene ${d.length} caracteres y Google corta hacia los 160`,
    ].filter(Boolean);
    notas.textContent = avisos.length ? `Ojo: ${avisos.join('; ')}.` : 'Título y descripción con buena longitud.';
  });
  const host = ctx.p.E.sitio ? new URL(ctx.p.E.sitio).host : location.host;
  return h(
    'section',
    { class: 'micms-google', 'aria-label': 'Vista previa en Google' },
    h('p', { class: 'micms-g-etiqueta' }, 'Así se verá en Google'),
    h('p', { class: 'micms-g-url' }, host),
    titulo,
    desc,
    notas,
  );
}
