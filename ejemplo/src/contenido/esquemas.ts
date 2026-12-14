// Qué se puede editar y con qué límites. micms genera el formulario a partir de aquí.
import { z } from 'astro/zod';
import { ordenSecciones, traducible } from 'micms/web';

export const Portada = z
  .object({
    titulo: z.string().min(1).max(40).meta({ etiqueta: 'Titular', ayuda: 'Lo primero que se lee.' }),
    texto: z.string().max(200).meta({ etiqueta: 'Texto', tipo: 'parrafo' }),
    estado: z
      .enum(['abierto', 'vacaciones', 'reformas'])
      .meta({ etiqueta: 'Aviso en la portada', opciones: { abierto: 'Ninguno (abierto)', vacaciones: 'Cerrado por vacaciones', reformas: 'Cerrado por reformas' } }),
    foto: z
      .object({
        archivo: z.string().meta({ etiqueta: 'Foto', tipo: 'imagen', imagen: { proporcion: 4 / 3, minAncho: 800 } }),
        alt: z.string().min(1).max(120).meta({ etiqueta: 'Descripción de la foto', ayuda: 'Para quien no la ve y para Google.' }),
      })
      .meta({ etiqueta: 'Foto principal' }),
  })
  .meta({ etiqueta: 'Portada', google: { titulo: '{titulo}', descripcion: '{texto}' } });

// Página en dos idiomas, con secciones que se pueden mover y ocultar.
export const IDIOMAS = ['es', 'ca'] as const;
const t = traducible(z, IDIOMAS);
const titulo = t(z.string().min(1).max(30).meta({ etiqueta: 'Título' }));
export const Taller = z
  .object({
    secciones: ordenSecciones(z),
    cabecera: z.object({ titulo }).meta({ etiqueta: 'Cabecera', seccion: 'fija' }),
    servicios: z
      .object({ titulo, lista: z.array(z.object({ nombre: titulo, precio: z.number().min(0).meta({ etiqueta: 'Precio' }) }).meta({ etiqueta: 'Servicio' })).min(1).max(8).meta({ etiqueta: 'Servicios' }) })
      .meta({ etiqueta: 'Servicios', seccion: 'obligatoria' }),
    equipo: z.object({ titulo }).meta({ etiqueta: 'Equipo', seccion: 'libre' }),
  })
  .meta({ etiqueta: 'Taller' });

export const ESQUEMAS = { 'portada.json': Portada, 'taller.json': Taller };
