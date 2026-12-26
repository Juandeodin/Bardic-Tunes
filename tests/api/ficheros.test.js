const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path   = require('node:path');
const { arrancarServidor, crearCarpeta, borrarCarpeta } = require('../ayudas/servidor');
const { crearWav } = require('../ayudas/audio');

const WAV = crearWav(0.1);

// Un proyecto de mentira, para poder tener config.js, music/ y data/ sin tocar los reales
let servidor, proyecto, musica, deConfig, ajena;
before(async () => {
    musica   = crearCarpeta({ '02 - Batalla.wav': WAV, 'Calma/Bosque.wav': WAV, 'notas.txt': 'secreto' });
    deConfig = crearCarpeta({ 'Puerto.wav': WAV });
    ajena    = crearCarpeta({ 'privado.wav': WAV, 'privado.txt': 'secreto' });
    proyecto = crearCarpeta({
        'index.html':        '<h1>Bardic</h1>',
        'config.js':         'const MUSIC_CONFIG = { folders: [' + JSON.stringify(deConfig) + '] };\nwindow.MUSIC_CONFIG = MUSIC_CONFIG;',
        'css/styles.css':    'body {}',
        'js/app.js':         '// app',
        'package.json':      '{}',
        'data/users.json':   '[{"passwordHash":"secreto"}]',
        'music/ROL/01. Taberna.wav':   WAV,
        'music/ROL/Sub/Mazmorra.wav':  WAV,
        'music/ROL/Jefe #1 al 50%.wav': WAV
    });
    servidor = await arrancarServidor({ carpetas: [musica], proyecto });
});
after(async () => {
    await servidor.parar();
    [proyecto, musica, deConfig, ajena].forEach(borrarCarpeta);
});

const pedir   = (ruta) => servidor.pedir('GET', ruta);
const listar  = (carpeta) => pedir('/api/files?folder=' + encodeURIComponent(carpeta));
const nombres = (r) => r.datos.files.map(f => f.name).sort();

test('sirve la aplicación', async () => {
    for (const ruta of ['/', '/index.html', '/config.js', '/css/styles.css', '/js/app.js', '/music/ROL/01.%20Taberna.wav']) {
        assert.equal((await pedir(ruta)).status, 200, ruta);
    }
});

test('no sirve los datos de usuario, se escriba como se escriba la ruta', async () => {
    const rutas = [
        '/data/users.json', '/DATA/users.json', '//data/users.json', '/%64ata/users.json', '/dat%61/users.json',
        '/data%2Fusers.json', '/js/..%2Fdata/users.json', '/js/..%5Cdata%5Cusers.json', '/music/..%2Fdata%2Fusers.json'
    ];
    for (const ruta of rutas) {
        const r = await pedir(ruta);
        assert.ok(r.status >= 400, ruta + ' respondió ' + r.status);
    }
});

test('no sirve el código del servidor ni otros ficheros del proyecto', async () => {
    for (const ruta of ['/server.js', '/package.json', '//server.js']) {
        assert.equal((await pedir(ruta)).status, 404, ruta);
    }
});

test('server-config devuelve las carpetas de MUSIC_FOLDERS', async () => {
    assert.deepEqual((await pedir('/api/server-config')).datos, { folders: [musica] });
});

test('lista una carpeta con sus subcarpetas, solo audio, y se puede reproducir', async () => {
    const r = await listar(musica);
    assert.deepEqual(nombres(r), ['Batalla', 'Bosque']);
    const bosque = r.datos.files.find(f => f.name === 'Bosque');
    assert.equal(bosque.path, path.basename(musica) + '/Calma/Bosque.wav');
    for (const f of r.datos.files) assert.deepEqual((await pedir(f.src)).datos, WAV);
});

test('las carpetas relativas al proyecto también se pueden reproducir', async () => {
    const r = await listar('music/ROL');
    assert.deepEqual(nombres(r), ['Jefe #1 al 50%', 'Mazmorra', 'Taberna']);
    for (const f of r.datos.files) assert.equal((await fetch(new URL(f.src, servidor.url + '/'))).status, 200, f.src);
});

test('se reproducen las canciones con #, % y otros caracteres especiales en la ruta', async () => {
    const rara = crearCarpeta({
        'Rol #1 100%/Tema #2.wav':        WAV,
        'Rol #1 100%/Al 50% de vida.wav': WAV,
        'Rol #1 100%/Raro%20.wav':        WAV,
        'Rol #1 100%/Sub #3/Ñu & +.wav':  WAV
    });
    const otro = await arrancarServidor({ carpetas: [rara] });
    try {
        const r = await otro.pedir('GET', '/api/files?folder=' + encodeURIComponent(path.join(rara, 'Rol #1 100%')));
        assert.equal(r.datos.files.length, 4);
        for (const f of r.datos.files) assert.deepEqual(await otro.pedir('GET', f.src), { status: 200, datos: WAV }, f.src);
    } finally {
        await otro.parar();
        borrarCarpeta(rara);
    }
});

test('el árbol de música devuelve rutas que se pueden reproducir', async () => {
    const files = (await pedir('/api/music-tree')).datos.folders.flatMap(f => f.files);
    assert.ok(files.some(f => f.path === 'music/ROL/Jefe #1 al 50%.wav'));
    for (const f of files) assert.equal((await pedir('/' + f.src)).status, 200, f.src);
});

test('permite las carpetas de config.js y las subcarpetas de las permitidas', async () => {
    assert.deepEqual(nombres(await listar(deConfig)), ['Puerto']);
    assert.deepEqual(nombres(await listar(path.join(musica, 'Calma'))), ['Bosque']);
});

test('no lista carpetas que no están configuradas', async () => {
    const carpetas = [ajena, path.dirname(musica), path.join(musica, '..', path.basename(ajena)), proyecto,
        path.join(proyecto, 'data'), 'data', '.', 'music/../data', musica + '-otra'];
    for (const carpeta of carpetas) assert.equal((await listar(carpeta)).status, 403, carpeta);
});

test('de una carpeta de música solo se sirve audio, y nunca fuera de ella', async () => {
    const { src } = (await listar(musica)).datos.files.find(f => f.name === 'Batalla');
    const base = src.slice(0, src.lastIndexOf('/'));
    const fuera = '..%2F' + path.basename(ajena) + '%2Fprivado.wav';
    for (const ruta of ['/notas.txt', '/' + fuera, '/' + fuera.replaceAll('%2F', '%5C'), '/%E0%A4%A']) {
        const r = await pedir(base + ruta);
        assert.ok(r.status >= 400, ruta + ' respondió ' + r.status);
    }
});

test('avisa si falta la carpeta o no existe', async () => {
    assert.equal((await pedir('/api/files')).status, 400);
    assert.equal((await listar('music/no-existe')).status, 404);
});
