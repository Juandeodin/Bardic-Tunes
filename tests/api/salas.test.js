const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { arrancarServidor, crearCarpeta, borrarCarpeta } = require('../ayudas/servidor');
const { crearWav } = require('../ayudas/audio');

let servidor, biblioteca;
before(async () => {
    biblioteca = crearCarpeta({ 'Bosque.wav': crearWav() });
    servidor   = await arrancarServidor({ carpetas: [biblioteca] });
});
after(async () => { await servidor.parar(); borrarCarpeta(biblioteca); });

const musica = (extra) => ({ src: '/user-music/x/a.mp3', name: 'Taberna', position: 12, playing: true, loop: false, ...extra });
const emitir = (usuario, extra = {}) =>
    usuario.put('/api/room', { session: 's1', seq: 1, state: { music: musica(), voices: [] }, ...extra });
const codigoDe = async (usuario) => (await usuario.get('/api/room')).datos.code;

/** Entra en una sala. siguiente() devuelve el próximo mensaje, o null si se cortó la conexión. */
async function escuchar(t, codigo, nombre = 'Lía') {
    const corte = new AbortController();
    t.after(() => corte.abort());
    const res    = await fetch(servidor.url + '/api/rooms/' + codigo + '/events?name=' + encodeURIComponent(nombre), { signal: corte.signal });
    const lector = res.body.getReader();
    let texto = '';
    return {
        status: res.status,
        salir:  () => corte.abort(),
        async siguiente() {
            for (;;) {
                const fin = texto.indexOf('\n\n');
                if (fin !== -1) {
                    const bloque = texto.slice(0, fin);
                    texto = texto.slice(fin + 2);
                    if (bloque.startsWith('data: ')) return JSON.parse(bloque.slice(6));
                    continue;
                }
                const { done, value } = await lector.read();
                if (done) return null;
                texto += Buffer.from(value).toString();
            }
        }
    };
}

test('la sala propia exige sesión', async () => {
    for (const [metodo, ruta] of [['GET', '/api/room'], ['PUT', '/api/room'], ['DELETE', '/api/room'], ['POST', '/api/room/code']]) {
        assert.equal((await servidor.pedir(metodo, ruta, metodo === 'PUT' ? {} : undefined)).status, 401, metodo + ' ' + ruta);
    }
});

test('el código es fijo, y al renovarlo el anterior deja de valer', async (t) => {
    const usuario = await servidor.registrar('Renueva');
    const codigo  = await codigoDe(usuario);
    assert.match(codigo, /^[2-9A-Z]{8}$/);
    assert.equal(await codigoDe(usuario), codigo);
    assert.equal((await servidor.pedir('GET', '/api/rooms/' + codigo.toLowerCase())).datos.host, 'Renueva');

    const oyente = await escuchar(t, codigo);
    await oyente.siguiente();
    const nuevo = (await usuario.post('/api/room/code')).datos.code;
    assert.notEqual(nuevo, codigo);
    assert.deepEqual(await oyente.siguiente(), { gone: true });
    assert.equal(await oyente.siguiente(), null);
    assert.equal((await servidor.pedir('GET', '/api/rooms/' + codigo)).status, 404);
    assert.equal((await servidor.pedir('GET', '/api/rooms/' + codigo + '/events')).status, 404);
    assert.equal((await servidor.pedir('GET', '/api/rooms/' + nuevo)).status, 200);
});

test('el oyente espera, recibe lo que suena y se entera del cierre', async (t) => {
    const usuario = await servidor.registrar('Directora');
    const oyente  = await escuchar(t, await codigoDe(usuario), 'Lía');
    assert.deepEqual(await oyente.siguiente(), { host: 'Directora', open: false });

    const r = await emitir(usuario);
    assert.deepEqual(r.datos.listeners, ['Lía']);
    let mensaje = await oyente.siguiente();
    assert.equal(mensaje.open, true);
    assert.deepEqual(mensaje.state, { music: musica(), voices: [] });

    // Quien entra más tarde sabe cuánto hace que llegó el estado
    await new Promise(r => setTimeout(r, 60));
    const tardio = await (await escuchar(t, await codigoDe(usuario), 'Bram')).siguiente();
    assert.ok(tardio.age >= 50 && tardio.age < 5000, 'age: ' + tardio.age);
    assert.equal(tardio.state.music.position, 12);

    await usuario.borrar('/api/room');
    mensaje = await oyente.siguiente();
    assert.deepEqual(mensaje, { host: 'Directora', open: false });
    assert.equal((await usuario.get('/api/room')).datos.open, false);
});

test('al salir un oyente desaparece de la lista', async (t) => {
    const usuario = await servidor.registrar('Contadora');
    const oyente  = await escuchar(t, await codigoDe(usuario), 'x'.repeat(80));
    await oyente.siguiente();
    assert.deepEqual((await usuario.get('/api/room')).datos.listeners, ['x'.repeat(30)]);
    oyente.salir();
    for (let i = 0; i < 50 && (await usuario.get('/api/room')).datos.listeners.length; i++) await new Promise(r => setTimeout(r, 20));
    assert.deepEqual((await usuario.get('/api/room')).datos.listeners, []);
});

test('el estado se limpia: ni audios de fuera ni campos o valores raros', async (t) => {
    const usuario = await servidor.registrar('Tramposa');
    const oyente  = await escuchar(t, await codigoDe(usuario));
    await oyente.siguiente();
    const voz = { key: 'k', src: '/music/a.ogg', volume: 9, loop: 1, elapsed: -4, extra: 'no' };
    await emitir(usuario, { state: {
        music:  musica({ src: 'https://malo.example/a.mp3' }),
        voices: [voz, { ...voz, src: '//malo.example/a.mp3' }, { ...voz, src: '/api/room' }, null]
    } });
    assert.deepEqual((await oyente.siguiente()).state, {
        music: null, voices: [{ key: 'k', src: '/music/a.ogg', volume: 1, loop: true, elapsed: 0 }]
    });
    await emitir(usuario, { state: { music: musica(), voices: Array(80).fill(voz) } });
    assert.equal((await oyente.siguiente()).state.voices.length, 50);
    for (const malo of [{ state: null }, { session: '' }, { session: 5 }]) assert.equal((await emitir(usuario, malo)).status, 400);
});

test('solo emite una pestaña: otra necesita tomar el relevo', async () => {
    const usuario = await servidor.registrar('Doble');
    await emitir(usuario);
    assert.equal((await emitir(usuario, { session: 's2' })).status, 409);
    assert.equal((await emitir(usuario, { session: 's2', takeOver: true })).status, 200);
    assert.equal((await emitir(usuario)).status, 409);
});

test('un estado atrasado no pisa al más reciente', async (t) => {
    const usuario = await servidor.registrar('Lenta');
    await emitir(usuario, { seq: 5 });
    await emitir(usuario, { seq: 4, state: { music: null, voices: [] } });
    const oyente = await escuchar(t, await codigoDe(usuario));
    assert.equal((await oyente.siguiente()).state.music.name, 'Taberna');
});

test('la sala tiene un máximo de oyentes', async (t) => {
    const usuario = await servidor.registrar('Popular');
    const codigo  = await codigoDe(usuario);
    await Promise.all(Array.from({ length: 50 }, () => escuchar(t, codigo)));
    assert.equal((await escuchar(t, codigo)).status, 503);
    assert.equal((await servidor.pedir('GET', '/api/rooms/' + codigo)).datos.full, true);
});

test('la página de la sala se sirve con y sin código', async () => {
    for (const ruta of ['/sala', '/sala/ABCD2345']) {
        const r = await servidor.pedir('GET', ruta);
        assert.equal(r.status, 200);
        assert.match(r.datos.toString(), /js\/roomListener\.js/);
    }
});

test('las carpetas configuradas se sirven desde el arranque, sin esperar a un escaneo', async () => {
    const otro = await arrancarServidor({ carpetas: [biblioteca] });
    try {
        const { files } = (await servidor.pedir('GET', '/api/files?folder=' + encodeURIComponent(biblioteca))).datos;
        assert.equal((await otro.pedir('GET', files[0].src)).status, 200);
    } finally { await otro.parar(); }
});
