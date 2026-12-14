// Errores de Zod → { ruta, mensaje } para el panel. En una unión (texto o texto por idioma, dirección o vacío…) Zod solo
// dice «Entrada inválida»: aquí se busca la opción que encaja con el dato y se da su error, con su campo.
export type Problema = { code?: string; path: PropertyKey[]; message: string; errors?: Problema[][]; origin?: string; minimum?: number | bigint; maximum?: number | bigint };

/** Los mensajes de largo que trae Zod son muy técnicos para el cliente. Si la web pone el suyo, se respeta. */
function claro(p: Problema) {
  if (p.origin !== 'string' || !/^Demasiado (pequeño|grande)/.test(p.message)) return p.message;
  if (p.code === 'too_small') return p.minimum == 1 ? 'No puede quedar vacío.' : `Demasiado corto: mínimo ${p.minimum} caracteres.`;
  return `Demasiado largo: máximo ${p.maximum} caracteres.`;
}

export function aplanarErrores(problemas: Problema[]): { ruta: (string | number)[]; mensaje: string }[] {
  return problemas.flatMap((p) => {
    const rama = p.code === 'invalid_union' ? p.errors?.find((r) => r.length && !r.some((x) => !x.path.length && x.code === 'invalid_type')) : undefined;
    if (rama) return aplanarErrores(rama.map((x) => ({ ...x, path: [...p.path, ...x.path] })));
    return [{ ruta: p.path.map((k) => (typeof k === 'symbol' ? String(k) : k)), mensaje: claro(p) }];
  });
}
