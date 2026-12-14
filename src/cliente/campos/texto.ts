// Texto: una línea, o caja de varias líneas si es largo; contador de caracteres y vista previa de titulares.
import { clave, obtener } from '../../comun/datos.ts';
import type { Esquema, Ruta } from '../../comun/esquema.ts';
import { conTexto, nombreIdioma, textoEn } from '../../comun/idiomas.ts';
import { marcas } from '../../comun/texto.ts';
import { h } from '../dom.ts';
import type { Ctx } from '../estado.ts';
import { cabecera, contenedor, errores, fijar, idCampo, valor } from './comun.ts';

const TIPOS: Record<string, string> = { email: 'email', url: 'url', telefono: 'tel' };

export function texto(ctx: Ctx, f: string, n: Esquema, ruta: Ruta, opcional: boolean) {
  // Texto por idioma: se escribe el del idioma elegido arriba; en los que no son el principal se enseña el original.
  const idiomas = n.traducible;
  const idioma = ctx.p.idioma;
  const traduciendo = Boolean(idiomas && idioma !== idiomas[0]);
  const guardado = () => valor(ctx, f, ruta);
  const id = idCampo(f, ruta);
  const k = clave(f, ruta);
  const largo = n.tipo === 'parrafo' || (n.maxLength ?? 0) > 90;
  const vacioPermitido = Boolean(n.vacioPermitido);
  const contador = h('span', { class: 'micms-contador', 'aria-live': 'polite' });
  const previa = n.tipo === 'titular' ? h('p', { class: 'micms-previa', 'aria-hidden': 'true' }) : null;
  const control = (largo ? h('textarea', { rows: 3 }) : h('input', { type: TIPOS[n.tipo ?? ''] ?? 'text' })) as HTMLInputElement | HTMLTextAreaElement;
  Object.assign(control, { id, value: idiomas ? textoEn(guardado(), idiomas, idioma) : String(guardado() ?? '') });
  if (idiomas) control.lang = idioma;
  if (n.maxLength) control.maxLength = n.maxLength;
  const original = idiomas && traduciendo ? textoEn(guardado(), idiomas, idiomas[0]) : '';
  const referencia = original ? h('p', { class: 'micms-original', id: `${id}-original`, lang: idiomas![0] }, h('span', {}, `En ${nombreIdioma(idiomas![0])}: `), original) : null;
  const falta = original ? h('p', { class: 'micms-falta' }, `Sin traducir: la web enseña el texto en ${nombreIdioma(idiomas![0])}.`) : null;
  const descrito = [n.ayuda && `${id}-ayuda`, referencia && `${id}-original`].filter(Boolean).join(' ');
  if (descrito) control.setAttribute('aria-describedby', descrito);
  if (!opcional && !traduciendo && (n.minLength ?? 0) > 0) control.required = true;

  const refrescar = () => {
    const v = control.value;
    if (n.maxLength) {
      contador.textContent = `${v.length}/${n.maxLength}`;
      contador.classList.toggle('lleno', v.length >= n.maxLength);
    }
    if (falta) falta.hidden = v.trim() !== '';
    if (previa) previa.innerHTML = marcas(v); // marcas() escapa el texto
    if (largo) {
      control.style.height = 'auto';
      control.style.height = `${control.scrollHeight + 2}px`;
    }
  };
  const recordatorio = ctx.p.revisar.has(k) ? h('p', { class: 'micms-revisar', role: 'status' }, 'Has cambiado la foto: revisa que esta descripción siga siendo correcta.') : null;
  control.addEventListener('input', () => {
    const v = control.value;
    if (idiomas && (traduciendo || typeof guardado() === 'object')) fijar(ctx, f, ruta, conTexto(guardado(), idiomas, idioma, v, obtener(ctx.p.original[f], ruta)));
    else fijar(ctx, f, ruta, v === '' && opcional && !vacioPermitido ? undefined : v);
    ctx.p.revisar.delete(k);
    recordatorio?.remove();
    refrescar();
    ctx.cambio();
  });
  requestAnimationFrame(refrescar);
  refrescar();
  const extra = idiomas ? h('span', { class: 'micms-extra' }, h('abbr', { class: 'micms-idioma', title: `Texto en ${nombreIdioma(idioma)}` }, idioma.toUpperCase()), contador) : contador;
  return contenedor(f, ruta, 'micms-campo', ...cabecera(n, ruta, id, extra), referencia, recordatorio, control, falta, previa, ...errores(ctx, f, ruta, idiomas));
}
