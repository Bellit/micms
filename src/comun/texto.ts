// Utilidades de texto del panel.

export const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Vista previa de un titular en HTML seguro: *subrayado* y [píldora]. */
export const marcas = (s: string) =>
  escapar(s)
    .replace(/\*([^*]+)\*/g, '<span class="micms-mark">$1</span>')
    .replace(/\[([^\]]+)\]/g, '<span class="micms-pill">$1</span>');

/** «sobreMi» → «Sobre mi». Para campos sin etiqueta. */
export const humano = (k: string) => k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());

/** `id` HTML estable a partir de la clave de un campo (el mismo en cada repintado, para devolver el foco). */
export const idDe = (clave: string) => `micms-${clave.replace(/[^A-Za-z0-9-]/g, (c) => `_${c.charCodeAt(0).toString(36)}`)}`;

/** Para buscar sin tener en cuenta mayúsculas ni acentos. */
export const normalizarBusqueda = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Recorta para un resumen de una línea. */
export const recortar = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
