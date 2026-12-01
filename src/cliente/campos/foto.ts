// Foto: miniatura, «Elegir/Cambiar foto» con recorte en el navegador y requisitos del diseño.
import { clave, obtener } from '../../comun/datos.ts';
import { etiquetaDe, type Esquema, type Ruta } from '../../comun/esquema.ts';
import { h } from '../dom.ts';
import { datosDe, type Ctx } from '../estado.ts';
import { prepararFoto, proporcionLegible } from '../fotos.ts';
import { contenedor, errores, fijar, idCampo, valor } from './comun.ts';

/** Nombre nuevo y único para una foto, a partir del campo que la contiene («retrato-k3x9.jpg»). */
function nombreNuevo(ruta: Ruta, ext: string) {
  const padre = ruta.length > 1 && typeof ruta[ruta.length - 2] === 'string' ? String(ruta[ruta.length - 2]) : 'foto';
  const base = padre.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'foto';
  return `${base}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}.${ext}`;
}

export function foto(ctx: Ctx, f: string, n: Esquema, ruta: Ruta) {
  const p = ctx.p;
  const id = idCampo(f, ruta);
  const archivo = String(valor(ctx, f, ruta) ?? '');
  const subida = p.subidas.get(archivo);
  const r = n.imagen ?? {};
  const requisitos = [r.proporcion && `Se recorta a ${proporcionLegible(r.proporcion)}`, r.minAncho && `mínimo ${r.minAncho} px de ancho`, r.transparente && 'PNG con fondo transparente']
    .filter(Boolean)
    .join(' · ');
  const problema = h('p', { class: 'micms-error', role: 'alert', hidden: true });
  const entrada = h('input', { id, type: 'file', accept: r.transparente ? 'image/png' : 'image/jpeg,image/png,image/webp', class: 'micms-oculto' }) as HTMLInputElement;
  entrada.addEventListener('change', async () => {
    const fichero = entrada.files?.[0];
    if (!fichero) return;
    problema.hidden = true;
    try {
      const nueva = await prepararFoto(fichero, r);
      const nombre = nombreNuevo(ruta, nueva.ext);
      p.subidas.set(nombre, nueva);
      fijar(ctx, f, ruta, nombre);
      // Si la foto tiene descripción al lado, hay que revisarla: describía la foto anterior.
      const hermanos = obtener(datosDe(p, f), ruta.slice(0, -1));
      if (hermanos && typeof hermanos === 'object' && 'alt' in hermanos) p.revisar.add(clave(f, [...ruta.slice(0, -1), 'alt']));
      p.foco = id;
      ctx.cambio(true);
    } catch (e) {
      problema.textContent = (e as Error).message;
      problema.hidden = false;
    }
    entrada.value = '';
  });
  const src = subida?.url ?? (archivo && p.E.imagenes.includes(archivo) ? ctx.api.imagen(archivo, p.E.commit) : '');
  return contenedor(
    f,
    ruta,
    'micms-campo micms-foto',
    h('div', { class: 'micms-etiqueta' }, h('span', {}, etiquetaDe(n, ruta))),
    n.ayuda ? h('p', { class: 'micms-ayuda-campo' }, n.ayuda) : null,
    h(
      'div',
      { class: 'micms-foto-fila' },
      src
        ? h('img', { src, alt: '', class: 'micms-miniatura', style: r.proporcion ? `aspect-ratio: ${r.proporcion}` : undefined })
        : h('div', { class: 'micms-miniatura vacia' }, 'Sin foto'),
      h(
        'div',
        {},
        h('label', { for: id, class: 'micms-btn secundario' }, archivo ? 'Cambiar foto' : 'Elegir foto'),
        entrada,
        requisitos ? h('p', { class: 'micms-ayuda-campo' }, requisitos) : null,
        subida ? h('p', { class: 'micms-ayuda-campo' }, `Nueva: ${subida.ancho}×${subida.alto} px · se sube al publicar`) : null,
      ),
    ),
    problema,
    ...errores(ctx, f, ruta),
  );
}
