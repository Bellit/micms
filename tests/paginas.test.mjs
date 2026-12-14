// Secciones que se mueven y ocultan, y textos por idioma (web.mjs y src/comun/). Con Zod de verdad se prueba en ejemplo/.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { repartirSecciones, traducir } from '../web.mjs';
import { aplanarErrores } from '../src/comun/errores.ts';
import { conTexto, idiomasDe, nombreIdioma, sinTraducir, textoEn, textoVisible } from '../src/comun/idiomas.ts';
import { buscar, indexar } from '../src/comun/indice.ts';
import { ORDEN, seccionDe, seccionesDe } from '../src/comun/secciones.ts';
import { esquemaEn, vacio } from '../src/comun/esquema.ts';
import { aplicarCambios, cambiosEntre } from '../src/comun/cambios.ts';
import { irA } from '../src/cliente/navegacion.ts';

const L = ['es', 'ca'];
const t = (etiqueta) => {
  const texto = { type: 'string', minLength: 1, maxLength: 40, etiqueta };
  return { anyOf: [texto, { type: 'object', properties: { es: texto, ca: { anyOf: [texto, { type: 'string', const: '' }] } }, required: ['es'] }], etiqueta, traducible: L };
};
const bloque = (etiqueta, seccion, properties = { titulo: t('Título') }) => ({ type: 'object', etiqueta, seccion, properties });
const ESQ = {
  type: 'object',
  etiqueta: 'Inicio',
  properties: {
    secciones: { type: 'object', tipo: 'secciones', etiqueta: 'Orden y visibilidad', properties: { orden: { type: 'array' }, ocultas: { type: 'array' } } },
    seo: { type: 'object', etiqueta: 'Google', properties: { titulo: t('Título') } },
    portada: bloque('Portada', 'fija'),
    servicios: bloque('Servicios', 'obligatoria', { lista: { type: 'array', items: { type: 'object', properties: { nombre: t('Nombre'), precio: { type: 'number' } } } } }),
    equipo: bloque('Equipo', 'libre'),
    visitas: bloque('Visitas', 'libre'),
    contacto: bloque('Contacto', 'fija'),
  },
};
const DATOS = {
  seo: { titulo: 'Taller' },
  portada: { titulo: { es: 'Bicis', ca: 'Bicis a punt' } },
  servicios: { lista: [{ nombre: { es: 'Puesta a punto' }, precio: 45 }, { nombre: { es: 'Frenos', ca: 'Frens' }, precio: 20 }] },
  equipo: { titulo: 'Quiénes somos' },
  visitas: { titulo: { es: 'Horario', ca: '' } },
  contacto: { titulo: { es: 'Ven', ca: 'Vine' } },
};

describe('orden y visibilidad de las secciones', () => {
  const modos = { portada: 'fija', servicios: 'obligatoria', equipo: 'libre', visitas: 'libre', contacto: 'fija' };
  test('sin nada guardado, el orden del esquema', () => {
    assert.deepEqual(repartirSecciones(modos, undefined), { orden: ['portada', 'servicios', 'equipo', 'visitas', 'contacto'], movibles: ['servicios', 'equipo', 'visitas'], ocultas: [] });
  });
  test('las fijas no se mueven ni se ocultan aunque el JSON lo diga; una obligatoria no se oculta', () => {
    const r = repartirSecciones(modos, { orden: ['contacto', 'visitas', 'equipo', 'servicios', 'portada'], ocultas: ['portada', 'servicios', 'equipo'] });
    assert.deepEqual(r.orden, ['portada', 'visitas', 'equipo', 'servicios', 'contacto']);
    assert.deepEqual(r.ocultas, ['equipo']);
  });
  test('contenido antiguo: ignora lo que no existe y coloca lo nuevo tras su anterior en el diseño', () => {
    const r = repartirSecciones(modos, { orden: ['visitas', 'borrada', 'servicios', 'visitas'], ocultas: ['borrada'] });
    assert.deepEqual(r.movibles, ['visitas', 'servicios', 'equipo']);
    assert.deepEqual(r.ocultas, []);
  });
  test('el panel enseña las secciones en el orden de la página; lo demás no se mueve', () => {
    const s = seccionesDe(ESQ, { ...DATOS, secciones: { orden: ['visitas', 'servicios', 'equipo'], ocultas: ['visitas'] } });
    assert.deepEqual(s.map((x) => x.id), [ORDEN, 'seo', 'portada', 'visitas', 'servicios', 'equipo', 'contacto']);
    assert.deepEqual(s.filter((x) => x.oculta).map((x) => x.id), ['visitas']);
    assert.equal(seccionDe(s, ['secciones', 'orden']), ORDEN);
  });
  test('mover una sección y editar un texto a la vez no chocan', () => {
    const antes = { ...DATOS, secciones: { orden: [], ocultas: [] } };
    const mio = { ...antes, secciones: { orden: ['equipo', 'servicios', 'visitas'], ocultas: [] } };
    const otro = { ...antes, equipo: { titulo: 'El equipo' } };
    const r = aplicarCambios(otro, cambiosEntre(antes, mio));
    assert.deepEqual(r.choques, []);
    assert.equal(r.datos.equipo.titulo, 'El equipo');
    assert.equal(r.datos.secciones.orden[0], 'equipo');
  });
});

describe('textos por idioma', () => {
  test('leer: un texto normal es del idioma principal; la web enseña el principal si falta', () => {
    assert.equal(textoEn('Hola', L, 'es'), 'Hola');
    assert.equal(textoEn('Hola', L, 'ca'), '');
    assert.equal(textoVisible({ es: 'Hola', ca: '' }, L, 'ca'), 'Hola');
    assert.equal(textoEn({ es: 'Hola', ca: 'Bon dia' }, L, 'ca'), 'Bon dia');
  });
  test('escribir: pasa a objeto con la primera traducción, siempre en el mismo orden', () => {
    assert.equal(conTexto('Hola', L, 'es', 'Buenas'), 'Buenas');
    assert.equal(JSON.stringify(conTexto('Hola', L, 'ca', 'Bon dia')), '{"es":"Hola","ca":"Bon dia"}');
    assert.equal(JSON.stringify(conTexto({ es: 'a', ca: 'b' }, L, 'es', 'c')), '{"es":"c","ca":"b"}');
  });
  test('escribir y borrar deja el valor publicado: no cuenta como cambio', () => {
    const v = conTexto('Hola', L, 'ca', 'x', 'Hola');
    assert.equal(conTexto(v, L, 'ca', '', 'Hola'), 'Hola');
    const o = { es: 'Hola', ca: '' };
    assert.deepEqual(conTexto(conTexto(o, L, 'ca', 'x', o), L, 'ca', '', o), o);
  });
  test('traducir: textos, listas y lo que no es texto por idioma', () => {
    assert.deepEqual(traducir(DATOS, 'ca', L).servicios, { lista: [{ nombre: 'Puesta a punto', precio: 45 }, { nombre: 'Frens', precio: 20 }] });
    assert.equal(traducir(DATOS, 'es', L).portada.titulo, 'Bicis');
    assert.deepEqual(traducir({ a: null, b: { es: 'x', otra: 'y' }, c: {} }, 'ca', L), { a: null, b: { es: 'x', otra: 'y' }, c: {} });
  });
  test('qué falta por traducir', () => {
    assert.deepEqual(sinTraducir(ESQ, DATOS, 'ca').map((r) => r.join('.')), ['seo.titulo', 'servicios.lista.0.nombre', 'equipo.titulo', 'visitas.titulo']);
    assert.deepEqual(idiomasDe(ESQ), L);
    assert.deepEqual(idiomasDe({ type: 'object', properties: { a: { type: 'string' } } }), []);
    assert.equal(nombreIdioma('ca'), 'catalán');
    assert.equal(nombreIdioma('es'), 'castellano');
  });
  test('el esquema lo trata como texto, también por debajo del idioma', () => {
    assert.equal(esquemaEn(ESQ, ['portada', 'titulo']).type, 'string');
    assert.equal(esquemaEn(ESQ, ['portada', 'titulo', 'ca']).etiqueta, 'Título');
    assert.equal(vacio(t('x')), '');
  });
  test('el buscador encuentra el texto en cualquier idioma y dice en cuál', () => {
    const idx = indexar('inicio.json', ESQ, DATOS);
    const [r] = buscar(idx, 'frens');
    assert.equal(r.idioma, 'ca');
    assert.equal(r.valor, 'Frens');
    assert.equal(buscar(idx, 'frenos')[0].idioma, undefined);
  });
  test('un error en la traducción abre ese idioma', () => {
    const p = { E: { ficheros: { 'inicio.json': { esquema: ESQ, datos: DATOS } } }, idiomas: L, idioma: 'es', pestana: '', seccion: {}, paginas: new Map(), abiertos: new Set() };
    const conIdioma = irA(p, 'inicio.json', ['portada', 'titulo', 'ca']);
    assert.equal(p.idioma, 'ca');
    assert.equal(conIdioma, irA(p, 'inicio.json', ['portada', 'titulo']));
  });
});

test('mensajes de largo claros; los que pone la web se respetan', () => {
  const e = (x) => aplanarErrores([{ path: ['a'], origin: 'string', ...x }])[0].mensaje;
  assert.equal(e({ code: 'too_small', minimum: 1, message: 'Demasiado pequeño: se esperaba…' }), 'No puede quedar vacío.');
  assert.equal(e({ code: 'too_big', maximum: 40, message: 'Demasiado grande: se esperaba…' }), 'Demasiado largo: máximo 40 caracteres.');
  assert.equal(e({ code: 'too_big', maximum: 40, message: 'Más corto, por favor' }), 'Más corto, por favor');
});

test('errores de una unión: los de la opción que encaja, con su campo', () => {
  const union = (path, errors) => ({ code: 'invalid_union', path, message: 'Entrada inválida', errors });
  const tipo = { code: 'invalid_type', path: [], message: 'tipo' };
  const largo = (path) => ({ code: 'too_big', path, message: 'largo' });
  assert.deepEqual(aplanarErrores([union(['a'], [[largo([])], [tipo]])]), [{ ruta: ['a'], mensaje: 'largo' }]);
  assert.deepEqual(aplanarErrores([union(['a'], [[tipo], [union(['ca'], [[largo([])], [{ code: 'invalid_value', path: [], message: 'x' }]])]])]), [{ ruta: ['a', 'ca'], mensaje: 'largo' }]);
  assert.deepEqual(aplanarErrores([union(['a'], [[tipo], [tipo]])]), [{ ruta: ['a'], mensaje: 'Entrada inválida' }]);
});
