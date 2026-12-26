const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { cargarClase } = require('../ayudas/navegador-falso');

const TRUENO = { id: 't', name: 'Trueno', src: '/t.mp3', volume: 0.5, loop: false };
const LLUVIA = { id: 'l', name: 'Lluvia', src: '/l.mp3', volume: 1, loop: true };

let Soundboard, entorno, tablero;
beforeEach(() => {
    ({ Soundboard, entorno } = cargarClase('soundboard.js', 'Soundboard'));
    tablero = new Soundboard();
});

/** Adelanta el reloj y los temporizadores del fundido. */
function avanzar(t, ms) {
    entorno.reloj.ahora += ms;
    t.mock.timers.tick(ms);
}

test('un efecto puntual repetido se superpone y se libera al acabar', () => {
    tablero.trigger(TRUENO);
    tablero.trigger(TRUENO);
    assert.equal(entorno.audios.length, 2);
    assert.equal(tablero.getPlayingCount(), 1, 'cuenta efectos distintos');
    entorno.audios[0].emitir('ended');
    assert.equal(tablero.isPlaying('t'), true);
    entorno.audios[1].emitir('ended');
    assert.equal(tablero.isPlaying('t'), false);
});

test('un efecto en bucle funciona como interruptor, con fundido', (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    tablero.trigger(LLUVIA);
    const [audio] = entorno.audios;
    assert.equal(audio.loop, true);
    tablero.trigger(LLUVIA);
    assert.equal(tablero.isPlaying('l'), false, 'apagándose ya no cuenta');
    avanzar(t, 200);
    assert.ok(audio.volume > 0 && audio.volume < 0.8, 'volumen a medio fundido: ' + audio.volume);
    assert.equal(audio.sonando, true);
    avanzar(t, 250);
    assert.equal(audio.sonando, false);
    assert.equal(entorno.audios.length, 1);
});

test('parar de inmediato no espera al fundido', () => {
    tablero.trigger(LLUVIA);
    tablero.stop('l', true);
    assert.equal(entorno.audios[0].sonando, false);
});

test('parar todo detiene todos los efectos', (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    tablero.trigger(TRUENO);
    tablero.trigger(LLUVIA);
    tablero.stopAll();
    assert.equal(tablero.getPlayingCount(), 0);
    avanzar(t, 500);
    assert.ok(entorno.audios.every(a => !a.sonando));
});

test('el volumen combina el general y el del efecto, en vivo', () => {
    tablero.setMasterVolume(0.5);
    tablero.trigger(TRUENO);
    assert.equal(entorno.audios[0].volume, 0.25);
    tablero.updateEffect({ ...TRUENO, volume: 1 });
    assert.equal(entorno.audios[0].volume, 0.5);
    tablero.setMasterVolume(7);
    assert.equal(entorno.audios[0].volume, 1);
    assert.equal(new Soundboard().getMasterVolume(), 1, 'se recuerda');
});

test('avisa una sola vez si un audio no se puede reproducir', async () => {
    const errores = [];
    tablero.onError = (e) => errores.push(e.name);
    tablero.trigger(TRUENO);
    entorno.audios[0].emitir('error');
    entorno.audios[0].emitir('error');
    assert.deepEqual(errores, ['Trueno']);
    assert.equal(tablero.isPlaying('t'), false);
});

test('getVoices() describe lo que suena para la sala', () => {
    tablero.setMasterVolume(0.1);   // el volumen general es solo de quien dirige
    tablero.trigger(TRUENO);
    tablero.trigger(TRUENO);
    entorno.reloj.ahora = 1500;
    const voces = tablero.getVoices();
    assert.notEqual(voces[0].key, voces[1].key);
    assert.deepEqual({ ...voces[0], key: '' }, { key: '', src: '/t.mp3', volume: 0.5, loop: false, elapsed: 1.5 });
});

test('getVoices() recuerda un rato los que acaban solos, pero no los parados', (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    tablero.trigger(TRUENO);
    tablero.trigger(LLUVIA);
    entorno.audios[0].emitir('ended');
    assert.equal(tablero.getVoices().length, 2);
    tablero.stop('l');
    assert.deepEqual(tablero.getVoices().map(v => v.src), ['/t.mp3'], 'apagándose ya no sale');
    avanzar(t, 10001);
    assert.equal(tablero.getVoices().length, 0);

    tablero.trigger(TRUENO);
    entorno.audios[2].emitir('ended');
    tablero.stopAll();
    assert.equal(tablero.getVoices().length, 0);
});
