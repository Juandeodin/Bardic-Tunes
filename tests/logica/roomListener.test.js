const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { cargarClase } = require('../ayudas/navegador-falso');

let RoomListener, entorno, oyente, musica;
beforeEach((t) => {
    t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
    ({ RoomListener, entorno } = cargarClase('roomListener.js', 'RoomListener'));
    entorno.reloj.ahora = 100000;
    oyente = new RoomListener();
    musica = oyente.music;
});

const cancion = (extra) => ({ src: '/music/a.mp3', name: 'Taberna', position: 10, playing: true, loop: false, ...extra });
const efecto  = (extra) => ({ key: 'k1', src: '/music/t.mp3', volume: 0.5, loop: false, elapsed: 0, ...extra });
const recibir = (music, voices = [], age = 0) => oyente.receive({ host: 'Volo', open: true, age, state: { music, voices } });
const sonando = () => [...oyente.voices.values()].filter(v => !v.fadeTimer).map(v => v.audio);
const vaciar  = () => new Promise(r => setImmediate(r));

function cargar(duracion) {
    musica.duration = duracion;
    musica.emitir('loadedmetadata');
}
function avanzar(t, ms) {
    entorno.reloj.ahora += ms;
    t.mock.timers.tick(ms);
}

test('entra en el segundo que toca, contando lo que tarda en cargar', () => {
    recibir(cancion(), [], 500);
    assert.equal(musica.sonando, false, 'sin duración aún no se puede colocar');
    entorno.reloj.ahora += 1500;
    cargar(100);
    assert.equal(musica.sonando, true);
    assert.equal(musica.currentTime, 12);
});

test('solo corrige los desfases que se notan', () => {
    recibir(cancion());
    cargar(100);
    musica.currentTime = 10.6;
    recibir(cancion());
    assert.equal(musica.currentTime, 10.6);
    recibir(cancion({ position: 40 }));
    assert.equal(musica.currentTime, 40);
});

test('en bucle da la vuelta, y el principio y el final no cuentan como desfase', () => {
    recibir(cancion({ loop: true, position: 95 }), [], 10000);
    cargar(100);
    assert.equal(musica.loop, true);
    assert.equal(musica.currentTime, 5);
    musica.currentTime = 99.8;
    recibir(cancion({ loop: true, position: 0.3 }));
    assert.equal(musica.currentTime, 99.8);
});

test('una canción que ya habría terminado no vuelve a empezar', () => {
    recibir(cancion({ position: 99 }), [], 5000);
    cargar(100);
    assert.equal(musica.sonando, false);
});

test('pausa, reanuda, cambia de canción y calla al cerrarse la sala', () => {
    recibir(cancion());
    cargar(100);
    recibir(cancion({ playing: false }));
    assert.equal(musica.sonando, false);
    recibir(cancion({ position: 10.5 }));
    assert.deepEqual([musica.sonando, musica.currentTime], [true, 10.5]);
    recibir(cancion({ src: '/music/b.mp3' }));
    assert.equal(musica.src, '/music/b.mp3');
    oyente.receive({ host: 'Volo', open: false });
    assert.equal(musica.sonando, false);
});

test('si falla la descarga de una canción, se reintenta con el siguiente mensaje', () => {
    recibir(cancion());
    musica.emitir('error');
    musica.src = '';
    recibir(cancion());
    assert.equal(musica.src, '/music/a.mp3');
});

test('un efecto suena una sola vez aunque el estado se repita', () => {
    recibir(null, [efecto()]);
    const [audio] = sonando();
    assert.deepEqual([audio.src, audio.sonando, audio.volume], ['/music/t.mp3', true, 0.4]);
    recibir(null, [efecto({ elapsed: 1 })]);
    assert.equal(sonando().length, 1);
    audio.emitir('ended');
    recibir(null, [efecto({ elapsed: 2 })]);
    assert.equal(sonando().length, 0);
});

test('al entrar tarde se omiten los efectos puntuales, pero no los de bucle', () => {
    recibir(null, [efecto({ elapsed: 2 }), efecto({ key: 'k2', src: '/music/l.mp3', elapsed: 60, loop: true })], 1500);
    assert.deepEqual(sonando().map(a => a.src), ['/music/l.mp3']);
});

test('un efecto que desaparece se funde y su Audio se reutiliza', (t) => {
    recibir(null, [efecto({ loop: true })]);
    const [audio] = sonando();
    recibir(null, []);
    avanzar(t, 200);
    assert.ok(audio.volume > 0 && audio.volume < 0.4);
    avanzar(t, 250);
    assert.equal(audio.sonando, false);
    recibir(null, [efecto({ key: 'k2' })]);
    assert.equal(sonando()[0], audio);
});

test('volumen y bucle de un efecto cambian en vivo', () => {
    recibir(null, [efecto()]);
    recibir(null, [efecto({ volume: 1, loop: true })]);
    const [audio] = sonando();
    assert.deepEqual([audio.volume, audio.loop], [0.8, true]);
    oyente.setSfxVolume(0.5);
    oyente.setMusicVolume(0.2);
    assert.deepEqual([audio.volume, musica.volume], [0.5, 0.2]);
});

test('hay sitio para más efectos que los reservados', () => {
    recibir(null, Array.from({ length: 12 }, (_, i) => efecto({ key: 'k' + i })));
    assert.equal(new Set(sonando()).size, 12);
});

test('si el navegador bloquea el sonido avisa, y un clic lo arregla', async () => {
    const avisos = [];
    oyente.onBlocked = (b) => avisos.push(b);
    musica.errorAlSonar = Object.assign(new Error(), { name: 'NotAllowedError' });
    recibir(cancion());
    cargar(100);
    await vaciar();
    assert.deepEqual(avisos, [true]);
    musica.errorAlSonar = null;
    oyente.unlock();
    assert.deepEqual(avisos, [true, false]);
    assert.equal(musica.sonando, true);
    assert.equal(musica.src, '/music/a.mp3');
});

test('informa de lo que suena', () => {
    const datos = [];
    oyente.onUpdate = (d) => datos.push(d);
    recibir(cancion());
    oyente.receive({ host: 'Volo', open: false });
    assert.deepEqual(datos, [
        { host: 'Volo', open: true, title: 'Taberna', playing: true },
        { host: 'Volo', open: false, title: '', playing: false }
    ]);
});

test('reintenta si la conexión se cierra del todo, salvo que el código ya no valga', async (t) => {
    let fuera = 0;
    oyente.onGone = () => fuera++;
    const caer = async () => {
        const conexion = entorno.conexiones.at(-1);
        conexion.readyState = 2;
        conexion.onerror();
        avanzar(t, RoomListener.RETRY_MS);
        await vaciar();
    };
    oyente.connect('ABCD2345', 'Lía');
    assert.equal(entorno.conexiones[0].url, '/api/rooms/ABCD2345/events?name=L%C3%ADa');
    entorno.conexiones[0].readyState = 0;
    entorno.conexiones[0].onerror();
    avanzar(t, 60000);
    assert.equal(entorno.conexiones.length, 1, 'un corte normal lo reintenta el navegador');

    entorno.responder = () => ({ status: 502 });
    await caer();
    assert.deepEqual([entorno.conexiones.length, fuera], [2, 0]);
    entorno.responder = () => ({ status: 404 });
    await caer();
    assert.deepEqual([entorno.conexiones.length, fuera], [2, 1]);
});

test('si se cambia el código, calla y avisa', () => {
    let fuera = 0;
    oyente.onGone = () => fuera++;
    oyente.connect('ABCD2345', 'Lía');
    recibir(cancion());
    cargar(100);
    entorno.conexiones[0].onmessage({ data: '{"gone":true}' });
    assert.deepEqual([fuera, musica.sonando, entorno.conexiones[0].readyState], [1, false, 2]);
});
