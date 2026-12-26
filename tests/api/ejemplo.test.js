const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { arrancarServidor } = require('../ayudas/servidor');

// El ejemplo es único para todo el servidor: cada test necesita el suyo
let servidor, admin;
beforeEach(async () => {
    servidor = await arrancarServidor({ admins: ['Admin'] });
    admin    = await servidor.registrar('Admin');
});
afterEach(() => servidor.parar());

/** Guarda en la cuenta del admin una playlist y un efecto con audio propio. */
async function prepararCuenta() {
    const cancion = (await admin.subir('tema.wav')).datos;
    const efecto  = (await admin.subir('trueno.wav', { sfx: true })).datos;
    await admin.put('/api/campaigns', {
        campaigns: [{ id: 'c1', name: 'Taberna', description: 'Noches de posada', tags: [], tracks: [
            { ...cancion, description: 'Entrada', tags: [] },
            { path: 'music/comun.mp3', name: 'comun', src: '/absolute-music/x/comun.mp3', tags: [] },
            { path: 'perdida.wav', name: 'perdida', src: '/user-music/Admin/no-existe.wav', tags: [] }
        ] }],
        soundEffects: [{ id: 's1', ...efecto, icon: '⚡', volume: 1, loop: false, folderId: 'f1' }],
        soundFolders: [{ id: 'f1', name: 'Clima', parentId: null }]
    });
}

test('solo un administrador puede publicar', async () => {
    const usuario = await servidor.registrar('Usuario');
    assert.equal((await usuario.post('/api/example')).status, 403);
    assert.equal((await usuario.get('/api/campaigns')).datos.hasExample, false);
});

test('publicar ofrece a todos las playlists, efectos y carpetas del admin', async () => {
    await prepararCuenta();
    const r = await admin.post('/api/example');
    assert.deepEqual(r.datos, { campaigns: 1, tracks: 2, soundEffects: 1, skipped: 1 });

    const usuario = await servidor.registrar('Usuario');
    assert.equal((await usuario.get('/api/campaigns')).datos.hasExample, true);
    const { datos } = await usuario.get('/api/example');
    assert.equal(datos.campaigns[0].name, 'Taberna');
    assert.equal(datos.campaigns[0].description, 'Noches de posada');
    assert.equal(datos.campaigns[0].tracks[0].description, 'Entrada');
    assert.equal(datos.campaigns[0].tracks[1].src, '/absolute-music/x/comun.mp3');
    assert.deepEqual(datos.soundFolders, [{ id: 'f1', name: 'Clima', parentId: null }]);
});

test('los audios publicados sobreviven aunque el admin borre los suyos', async () => {
    await prepararCuenta();
    await admin.post('/api/example');
    await admin.borrar('/api/upload?file=tema.wav');
    await admin.borrar('/api/upload?file=trueno.wav&type=sfx');

    const { datos } = await admin.get('/api/example');
    for (const src of [datos.campaigns[0].tracks[0].src, datos.soundEffects[0].src]) {
        assert.match(src, /^\/example-music\//);
        assert.equal((await servidor.pedir('GET', src)).status, 200);
    }
});

test('no se pueden publicar ficheros de fuera de las subidas', async () => {
    await admin.put('/api/campaigns', { campaigns: [], soundEffects: [
        { id: 's1', name: 'x', src: '/user-music/..%2Fusers.json' },
        { id: 's2', name: 'y', src: '/user-music/../../fuera.wav' }
    ] });
    assert.deepEqual((await admin.post('/api/example')).datos, { campaigns: 0, tracks: 0, soundEffects: 0, skipped: 2 });
});
