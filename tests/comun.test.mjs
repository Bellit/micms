// Lógica pura del panel (src/comun/): datos por ruta, paginación, secciones, buscador y textos.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { clave, mover, moverA, obtener, poner } from '../src/comun/datos.ts';
import { paginaDe, paginar, tamPagina } from '../src/comun/paginas.ts';
import { GENERAL, GOOGLE, seccionDe, seccionesDe } from '../src/comun/secciones.ts';
import { buscar, indexar } from '../src/comun/indice.ts';
import { esquemaEn, etiquetaDe } from '../src/comun/esquema.ts';
import { idDe, marcas, normalizarBusqueda } from '../src/comun/texto.ts';

const txt = (etiqueta, max = 40) => ({ type: 'string', maxLength: max, etiqueta });
const ESQ = {
  type: 'object',
  etiqueta: 'Portada',
  properties: {
    titulo: txt('Titular'),
    hero: { type: 'object', etiqueta: 'Cabecera', properties: { entradilla: txt('Entradilla', 200), cta: txt('Botón') } },
    texto: txt('Texto'),
    preguntas: {
      type: 'array',
      etiqueta: 'Preguntas frecuentes',
      items: { type: 'object', etiqueta: 'Pregunta', properties: { pregunta: txt('Pregunta'), respuesta: txt('Respuesta', 300) } },
    },
    etiquetas: { type: 'array', items: { type: 'string' } },
    precios: { type: 'array', items: { type: 'number' } },
    aviso: { anyOf: [{ type: 'object', properties: { texto: txt('Texto del aviso') } }, { type: 'null' }], etiqueta: 'Aviso' },
    plan: { type: 'object', properties: { esServicio: { type: 'boolean' }, nombre: { ...txt('Nombre'), ocultarSi: 'esServicio' } } },
  },
};
const DATOS = {
  titulo: 'Hola',
  hero: { entradilla: 'Nutrición deportiva', cta: 'Reservar' },
  texto: 'Algo',
  preguntas: [
    { pregunta: '¿Cuánto dura?', respuesta: 'Una hora' },
    { pregunta: '¿Dónde?', respuesta: 'En Barcelona o en línea' },
  ],
  etiquetas: ['a', 'b'],
  precios: [10, 20],
  aviso: null,
  plan: { esServicio: true, nombre: 'Oculto' },
};

describe('datos', () => {
  test('obtener y poner por ruta, también en listas; undefined borra', () => {
    const d = structuredClone(DATOS);
    assert.equal(obtener(d, ['preguntas', 1, 'respuesta']), 'En Barcelona o en línea');
    poner(d, ['preguntas', 0, 'pregunta'], 'Nueva');
    assert.equal(d.preguntas[0].pregunta, 'Nueva');
    poner(d, ['hero', 'cta'], undefined);
    assert.ok(!('cta' in d.hero));
    poner(d, ['no', 'existe'], 1); // padre inexistente: no rompe
    assert.equal(obtener(d, ['no', 'existe']), undefined);
  });
  test('clave y mover', () => {
    assert.equal(clave('portada.json', ['hero', 'franjas', 0]), 'portada.json:hero.franjas.0');
    assert.deepEqual(mover([1, 2, 3], 0, 1), [2, 1, 3]);
    assert.deepEqual(mover([1, 2, 3], 2, 3), [1, 2, 3]); // fuera de rango: copia igual
    assert.deepEqual(moverA([1, 2, 3, 4], 0, 2), [2, 3, 1, 4]);
    assert.deepEqual(moverA([1, 2, 3, 4], 3, 0), [4, 1, 2, 3]);
  });
});

describe('paginación', () => {
  test('páginas, límites y ajuste si se sale', () => {
    assert.deepEqual(paginar(12, 5, 0), { pagina: 0, paginas: 3, desde: 0, hasta: 5 });
    assert.deepEqual(paginar(12, 5, 2), { pagina: 2, paginas: 3, desde: 10, hasta: 12 });
    assert.equal(paginar(12, 5, 9).pagina, 2);
    assert.equal(paginar(12, 5, -1).pagina, 0);
    assert.deepEqual(paginar(0, 5, 0), { pagina: 0, paginas: 1, desde: 0, hasta: 0 });
    assert.equal(paginaDe(0, 5), 0);
    assert.equal(paginaDe(5, 5), 1);
    assert.equal(paginaDe(11, 5), 2);
  });
  test('tamaño: filas de texto 10, tarjetas 5', () => {
    assert.equal(tamPagina(ESQ.properties.etiquetas), 10);
    assert.equal(tamPagina(ESQ.properties.preguntas), 5);
  });
});

describe('secciones', () => {
  test('un bloque por sección y los sueltos juntos en «General», en el sitio del primero', () => {
    const s = seccionesDe(ESQ);
    assert.deepEqual(
      s.map((x) => x.id),
      [GENERAL, 'hero', 'preguntas', 'etiquetas', 'precios', 'aviso', 'plan'],
    );
    assert.deepEqual(s[0].claves, ['titulo', 'texto']);
    assert.equal(s[0].titulo, 'General');
    assert.equal(s[1].titulo, 'Cabecera');
    assert.equal(seccionDe(s, ['texto']), GENERAL);
    assert.equal(seccionDe(s, ['preguntas', 1, 'respuesta']), 'preguntas');
  });
  test('«Cómo sale en Google» al final, con los campos que usa; no roba la sección de esos campos', () => {
    const s = seccionesDe({ ...ESQ, google: { titulo: '{titulo} · {nada}', descripcion: '{texto}' } });
    const g = s[s.length - 1];
    assert.equal(g.id, GOOGLE);
    assert.deepEqual(g.claves, ['titulo', 'texto']);
    assert.equal(seccionDe(s, ['titulo']), GENERAL);
  });
});

describe('buscador', () => {
  const idx = indexar('portada.json', ESQ, DATOS);
  test('indexa hojas con su camino; no entra en lo desactivado ni en lo oculto', () => {
    const r = idx.find((e) => e.ruta.join('.') === 'preguntas.1.respuesta');
    assert.deepEqual(r.camino, ['Preguntas frecuentes', 'Pregunta 2']);
    assert.equal(r.etiqueta, 'Respuesta');
    assert.ok(idx.some((e) => e.ruta.join('.') === 'aviso' && e.valor === '(desactivado)'));
    assert.ok(!idx.some((e) => e.ruta.join('.') === 'aviso.texto'));
    assert.ok(!idx.some((e) => e.ruta.join('.') === 'plan.nombre'));
    assert.ok(idx.some((e) => e.ruta.join('.') === 'precios' && e.valor === '10; 20'));
  });
  test('busca por nombre y por valor, sin acentos ni mayúsculas; el nombre primero', () => {
    assert.equal(buscar(idx, 'entradilla')[0].ruta.join('.'), 'hero.entradilla');
    assert.equal(buscar(idx, 'NUTRICION')[0].ruta.join('.'), 'hero.entradilla');
    assert.equal(buscar(idx, 'barcelona')[0].ruta.join('.'), 'preguntas.1.respuesta');
    assert.equal(buscar(idx, 'respuesta barcelona').length, 1);
    assert.deepEqual(buscar(idx, ' '), []);
    assert.deepEqual(buscar(idx, 'zzzz'), []);
  });
});

describe('esquema y textos', () => {
  test('esquemaEn sigue propiedades, listas y anulables', () => {
    assert.equal(esquemaEn(ESQ, ['preguntas', 3, 'respuesta']).maxLength, 300);
    assert.equal(esquemaEn(ESQ, ['aviso', 'texto']).etiqueta, 'Texto del aviso');
    assert.equal(esquemaEn(ESQ, ['nada']), undefined);
    assert.equal(etiquetaDe({}, ['sobreMi']), 'Sobre Mi');
    assert.equal(etiquetaDe({}, ['lista', 2]), '3');
  });
  test('ids estables y distintos; marcas seguras', () => {
    assert.equal(idDe('a.json:x.0'), idDe('a.json:x.0'));
    assert.notEqual(idDe('a.json:a.b'), idDe('a.json:a_b'));
    assert.match(idDe('a.json:x.0'), /^micms-[A-Za-z0-9_-]+$/);
    assert.equal(marcas('<b>*hola*</b> [x]'), '&lt;b&gt;<span class="micms-mark">hola</span>&lt;/b&gt; <span class="micms-pill">x</span>');
    assert.equal(normalizarBusqueda('Teléfono ÁÉÍ'), 'telefono aei');
  });
});

describe('navegación hasta un campo (buscador y errores al publicar)', async () => {
  const { irA } = await import('../src/cliente/navegacion.ts');
  test('abre la pestaña, la sección, la página de la lista y la tarjeta', () => {
    const p = { E: { ficheros: { 'portada.json': { esquema: ESQ, datos: DATOS } } }, pestana: '', seccion: {}, paginas: new Map(), abiertos: new Set() };
    const id = irA(p, 'portada.json', ['preguntas', 7, 'respuesta']);
    assert.equal(p.pestana, 'portada.json');
    assert.equal(p.seccion['portada.json'], 'preguntas');
    assert.equal(p.paginas.get('portada.json:preguntas'), 1); // 5 por página: el 8.º está en la segunda
    assert.ok(p.abiertos.has('portada.json:preguntas.7'));
    assert.match(id, /\*$/);
    assert.equal(irA(p, 'no-existe.json', ['x']), null);
  });
});

describe('borrador', async () => {
  const { crearBorrador, leerBorrador, recuperable, CADUCIDAD } = await import('../src/comun/borrador.ts');
  const orig = { 'a.json': { t: 'hola', foto: { archivo: 'vieja.jpg', alt: 'x' } }, 'b.json': { n: 1 } };
  const actual = { 'a.json': { t: 'adiós', foto: { archivo: 'nueva-1.jpg', alt: 'y' } }, 'b.json': { n: 1 } };
  test('solo guarda los campos cambiados; sin cambios, nada', () => {
    const b = crearBorrador('c1', actual, orig, ['nueva-1.jpg'], 1000);
    assert.deepEqual(Object.keys(b.cambios), ['a.json']);
    assert.deepEqual(b.cambios['a.json'].map((c) => c.ruta.join('.')), ['t', 'foto.archivo', 'foto.alt']);
    assert.equal(crearBorrador('c1', orig, orig, [], 1000), null);
  });
  test('al recuperar, las fotos no subidas vuelven a la publicada; descarta lo caducado, roto o antiguo', () => {
    const b = crearBorrador('c1', actual, orig, ['nueva-1.jpg'], 1000);
    const leido = leerBorrador(JSON.stringify(b), 2000);
    assert.deepEqual(recuperable(leido, orig), { datos: { 'a.json': { t: 'adiós', foto: { archivo: 'vieja.jpg', alt: 'y' } } }, choques: [] });
    assert.equal(leerBorrador(JSON.stringify(b), 1000 + CADUCIDAD + 1), null);
    assert.equal(leerBorrador('{roto', 0), null);
    assert.equal(leerBorrador(JSON.stringify({ v: 1, commit: 'c', guardado: 1000, datos: {} }), 2000), null);
    // Un fichero que ya no existe no se recupera.
    assert.deepEqual(recuperable(leido, { 'b.json': { n: 1 } }), { datos: {}, choques: [] });
  });
  test('no pisa lo publicado entretanto en otros campos (caso real de la fase 2)', () => {
    // El cliente cambia el titular; mientras, desde GitHub se cambia la entradilla.
    const base = { 'p.json': { hero: { titular: 'A', entradilla: 'online.' } } };
    const cliente = { 'p.json': { hero: { titular: 'B', entradilla: 'online.' } } };
    const publicado = { 'p.json': { hero: { titular: 'A', entradilla: 'online...' } } };
    const b = crearBorrador('c1', cliente, base, [], 1000);
    assert.deepEqual(recuperable(b, publicado), { datos: { 'p.json': { hero: { titular: 'B', entradilla: 'online...' } } }, choques: [] });
    // Si los dos tocaron el mismo campo, gana el borrador y se avisa.
    const otro = { 'p.json': { hero: { titular: 'C', entradilla: 'online.' } } };
    const r = recuperable(b, otro);
    assert.equal(r.datos['p.json'].hero.titular, 'B');
    assert.deepEqual(r.choques, [{ fichero: 'p.json', ruta: ['hero', 'titular'] }]);
  });
});

describe('cambios campo a campo', async () => {
  const { cambiosEntre, aplicarCambios } = await import('../src/comun/cambios.ts');
  test('las listas cuentan como un campo; un bloque que ya no existe no se rellena', () => {
    const a = { l: [1, 2], o: { x: 1 }, n: null };
    const b = { l: [2, 1], o: { x: 1, y: 2 }, n: null };
    assert.deepEqual(cambiosEntre(a, b).map((c) => c.ruta.join('.')), ['l', 'o.y']);
    const r = aplicarCambios({ l: [1, 2], o: null }, cambiosEntre(a, b));
    assert.deepEqual(r.datos, { l: [2, 1], o: null });
    assert.deepEqual(r.choques, [['o', 'y']]);
  });
});

describe('version.json', async () => {
  const { commitCompilado } = await import('../index.mjs');
  const SHA = 'a'.repeat(40);
  const sinGit = () => { throw new Error('sin git'); };
  test('se queda con la primera variable que trae un commit de verdad, no el nombre de la rama', () => {
    assert.deepEqual(commitCompilado({ WORKERS_CI_COMMIT_SHA: 'main', GITHUB_SHA: SHA }, sinGit), { commit: SHA, origen: 'GITHUB_SHA' });
  });
  test('en integración continua sin variables útiles, pregunta a git; a mano, null', () => {
    assert.deepEqual(commitCompilado({ CI: 'true', WORKERS_CI_COMMIT_SHA: 'main' }, () => `${SHA}\n`), { commit: SHA, origen: 'git' });
    assert.deepEqual(commitCompilado({}, () => `${SHA}\n`), { commit: null, origen: null });
    assert.deepEqual(commitCompilado({ CI: '1' }, sinGit), { commit: null, origen: null });
  });
});
