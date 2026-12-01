// Publicar y esperar a que la web publicada tenga los cambios.
// Mientras espera, solo se actualiza el aviso: el formulario no se repinta (no se pierde lo que se escribe).
import type { Api } from './api.ts';
import { cambiados, datosDe, type Panel } from './estado.ts';
import { textoChoques, traerYMantener } from './fusion.ts';
import { irA } from './navegacion.ts';

type Acciones = {
  /** Repinta todo (tras errores o al recargar). */
  repintar: () => void;
  /** Repinta solo los avisos y la barra. */
  avisar: () => void;
  /** Vuelve a cargar el contenido del servidor. */
  recargar: () => Promise<void>;
};

const ESPERA_MAX = 10 * 60_000;
const INTERVALO = 5000;

export function crearPublicacion(p: Panel, api: Api, a: Acciones) {
  async function esperar(commit: string) {
    if (p.autoPublica === false) {
      p.aviso = { texto: 'Cambios guardados. Esta web se publica a mano: se verán en cuanto se vuelva a publicar.', tipo: 'ok' };
      return a.avisar();
    }
    p.aviso = { texto: 'Cambios guardados. Actualizando la web… (suele tardar uno o dos minutos)', tipo: 'info' };
    a.avisar();
    const hasta = Date.now() + ESPERA_MAX;
    while (Date.now() < hasta) {
      await new Promise((r) => setTimeout(r, INTERVALO));
      if ((await api.version()) === commit) {
        p.aviso = { texto: '¡Publicado! Los cambios ya se ven en la web.', tipo: 'ok', enlace: true };
        return a.avisar();
      }
    }
    p.aviso = { texto: 'Los cambios están guardados, pero la web tarda más de lo normal en actualizarse. Mira la web dentro de un rato.', tipo: 'info' };
    a.avisar();
  }

  async function publicar() {
    const c = cambiados(p);
    if (!c.length || p.publicando) return;
    p.publicando = true;
    p.aviso = null;
    a.avisar();
    const ficheros = Object.fromEntries(c.map((f) => [f, datosDe(p, f)]));
    const texto = JSON.stringify(ficheros);
    // Solo las fotos nuevas que se usan en lo que se publica.
    const fotos = Object.fromEntries([...p.subidas].filter(([n]) => texto.includes(`"${n}"`)).map(([n, x]) => [n, x.base64]));
    const r = await api.publicar({ base: p.E.commit, ficheros, fotos });
    p.publicando = false;

    if (!r.conexion) {
      p.aviso = { texto: 'No hay conexión: no se ha publicado nada. Prueba otra vez.', tipo: 'err' };
      return a.avisar();
    }
    if (r.status === 401) {
      p.aviso = { texto: 'La sesión ha caducado: no se ha publicado nada. Abre el panel en otra pestaña, entra y vuelve aquí a publicar.', tipo: 'err' };
      return a.avisar();
    }
    if (r.status >= 200 && r.status < 300) {
      p.errores = [];
      if (!r.commit) {
        p.aviso = { texto: 'No había nada nuevo que publicar.', tipo: 'info' };
        return a.avisar();
      }
      await a.recargar();
      void esperar(r.commit);
      return;
    }
    if (r.status === 409) {
      // Alguien ha publicado antes: se trae lo nuevo y se mantienen los cambios del cliente encima. No se publica
      // solo: que lo revise.
      const est = await api.estado();
      if (est.ok) {
        const choques = traerYMantener(p, est.E);
        p.errores = [];
        p.aviso = { texto: `No se ha publicado: mientras editabas se publicó otra versión. Ya la tienes aquí, con tus cambios encima. Revísalos y vuelve a pulsar «Publicar».${textoChoques(p, choques)}`, tipo: 'info' };
        return a.repintar();
      }
    }
    const errores = r.errores ?? [{ mensaje: 'No se ha podido publicar.' }];
    const conCampo = errores.filter((e) => e.fichero && e.ruta?.length);
    p.aviso = { texto: conCampo.length ? `No se ha publicado nada: revisa ${conCampo.length > 1 ? `los ${conCampo.length} campos marcados` : 'el campo marcado'} en rojo.` : errores[0].mensaje, tipo: 'err' };
    // 422: errores de campo, se muestran en su sitio. Otros: el mensaje ya está en el aviso.
    p.errores = r.status === 422 ? errores : [];
    if (conCampo.length) p.foco = irA(p, conCampo[0].fichero!, conCampo[0].ruta!);
    a.repintar();
  }

  return { publicar, esperar };
}
