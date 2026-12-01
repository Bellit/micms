// Texto: una línea, o caja de varias líneas si es largo; contador de caracteres y vista previa de titulares.
import { clave } from '../../comun/datos.ts';
import type { Esquema, Ruta } from '../../comun/esquema.ts';
import { marcas } from '../../comun/texto.ts';
import { h } from '../dom.ts';
import type { Ctx } from '../estado.ts';
import { cabecera, contenedor, errores, fijar, idCampo, valor } from './comun.ts';

const TIPOS: Record<string, string> = { email: 'email', url: 'url', telefono: 'tel' };

export function texto(ctx: Ctx, f: string, n: Esquema, ruta: Ruta, opcional: boolean) {
  const id = idCampo(f, ruta);
  const k = clave(f, ruta);
  const largo = n.tipo === 'parrafo' || (n.maxLength ?? 0) > 90;
  const vacioPermitido = Boolean(n.vacioPermitido);
  const contador = h('span', { class: 'micms-contador', 'aria-live': 'polite' });
  const previa = n.tipo === 'titular' ? h('p', { class: 'micms-previa', 'aria-hidden': 'true' }) : null;
  const control = (largo ? h('textarea', { rows: 3 }) : h('input', { type: TIPOS[n.tipo ?? ''] ?? 'text' })) as HTMLInputElement | HTMLTextAreaElement;
  Object.assign(control, { id, value: String(valor(ctx, f, ruta) ?? '') });
  if (n.maxLength) control.maxLength = n.maxLength;
  if (n.ayuda) control.setAttribute('aria-describedby', `${id}-ayuda`);
  if (!opcional && (n.minLength ?? 0) > 0) control.required = true;

  const refrescar = () => {
    const v = control.value;
    if (n.maxLength) {
      contador.textContent = `${v.length}/${n.maxLength}`;
      contador.classList.toggle('lleno', v.length >= n.maxLength);
    }
    if (previa) previa.innerHTML = marcas(v); // marcas() escapa el texto
    if (largo) {
      control.style.height = 'auto';
      control.style.height = `${control.scrollHeight + 2}px`;
    }
  };
  const recordatorio = ctx.p.revisar.has(k) ? h('p', { class: 'micms-revisar', role: 'status' }, 'Has cambiado la foto: revisa que esta descripción siga siendo correcta.') : null;
  control.addEventListener('input', () => {
    fijar(ctx, f, ruta, control.value === '' && opcional && !vacioPermitido ? undefined : control.value);
    ctx.p.revisar.delete(k);
    recordatorio?.remove();
    refrescar();
    ctx.cambio();
  });
  requestAnimationFrame(refrescar);
  refrescar();
  return contenedor(f, ruta, 'micms-campo', ...cabecera(n, ruta, id, contador), recordatorio, control, previa, ...errores(ctx, f, ruta));
}
