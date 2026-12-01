// Llamadas del panel al servidor. Las direcciones ya llevan la base y la barra final de la web.
import type { Contenido, ErrorCampo } from './estado.ts';

export type Api = ReturnType<typeof crearApi>;

/** `plantilla`: dirección de la API con «ACCION» en el sitio de la acción (data-api del panel). */
export function crearApi(plantilla: string, urlVersion: string) {
  const url = (accion: string) => plantilla.replace('ACCION', accion);
  return {
    url,

    /** Contenido actual. `sesion: false` si ha caducado (hay que recargar para entrar otra vez). */
    async estado(): Promise<{ ok: true; E: Contenido } | { ok: false; sesion?: false; mensaje: string }> {
      let r: Response;
      try {
        r = await fetch(url('estado'), { cache: 'no-store' });
      } catch {
        return { ok: false, mensaje: 'No hay conexión. Comprueba internet y recarga la página.' };
      }
      if (r.status === 401 || r.redirected || !r.headers.get('Content-Type')?.includes('json')) return { ok: false, sesion: false, mensaje: 'La sesión ha caducado.' };
      const cuerpo = await r.json();
      return r.ok ? { ok: true, E: cuerpo } : { ok: false, mensaje: cuerpo.errores?.[0]?.mensaje ?? 'No se ha podido cargar el contenido.' };
    },

    /** Publica. `conexion: false` si no ha llegado al servidor. */
    async publicar(cuerpo: unknown): Promise<{ conexion: false } | { conexion: true; status: number; commit?: string | null; errores?: ErrorCampo[] }> {
      try {
        const r = await fetch(url('publicar'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
        const json = await r.json().catch(() => ({}));
        return { conexion: true, status: r.status, ...json };
      } catch {
        return { conexion: false };
      }
    },

    /** Commit con el que se compiló la web publicada: string, null (compilada a mano) o undefined (no se sabe). */
    async version(): Promise<string | null | undefined> {
      try {
        const r = await fetch(`${urlVersion}?t=${Date.now()}`, { cache: 'no-store' });
        return r.ok ? ((await r.json()).commit as string | null) : undefined;
      } catch {
        return undefined;
      }
    },

    /** Dirección de una foto del repositorio en un commit. */
    imagen: (archivo: string, commit: string) => `${url('imagen')}?archivo=${encodeURIComponent(archivo)}&ref=${commit}`,
  };
}
