const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { cargarClase } = require('../ayudas/navegador-falso');

let AudioPlayer, entorno, reproductor;
beforeEach(() => {
    ({ AudioPlayer, entorno } = cargarClase('player.js', 'AudioPlayer'));
    reproductor = new AudioPlayer();
});

test('la fuente se elige en este orden: fichero local, src, path', () => {
    const file = new File(['x'], 'a.mp3');
    reproductor.loadTrack({ name: 'a', file, src: '/a.mp3', path: 'a.mp3' });
    assert.match(reproductor.audio.src, /^blob:/);
    reproductor.loadTrack({ name: 'a', file: null, src: '/a.mp3', path: 'a.mp3' });
    assert.equal(reproductor.audio.src, '/a.mp3');
    reproductor.loadTrack({ name: 'a', path: 'a.mp3' });
    assert.equal(reproductor.audio.src, 'a.mp3');
});

test('reproducir y pausar avisan del cambio de estado', async () => {
    const estados = [];
    reproductor.onPlayStateChange = (suena) => estados.push(suena);
    await reproductor.play();
    assert.deepEqual(estados, [], 'sin pista cargada no hace nada');
    reproductor.loadTrack({ name: 'a', src: '/a.mp3' });
    await reproductor.play();
    reproductor.togglePlay();
    assert.deepEqual(estados, [true, false]);
});

test('avisa al terminar la pista y al conocer su duración', () => {
    let terminadas = 0, info;
    reproductor.onTrackEnd = () => terminadas++;
    reproductor.onTrackLoaded = (i) => { info = i; };
    reproductor.loadTrack({ name: 'Taberna', folder: 'ROL', src: '/a.mp3' });
    reproductor.audio.duration = 90;
    reproductor.audio.emitir('loadedmetadata');
    reproductor.audio.emitir('ended');
    assert.deepEqual(info, { duration: 90, title: 'Taberna', folder: 'ROL' });
    assert.equal(terminadas, 1);
});

test('saltar no se sale de la canción', () => {
    reproductor.seek(10);
    assert.equal(reproductor.getCurrentTime(), 0, 'sin duración conocida no salta');
    reproductor.audio.duration = 100;
    reproductor.seekToPercent(50);
    assert.equal(reproductor.getCurrentTime(), 50);
    reproductor.skip(80);
    assert.equal(reproductor.getCurrentTime(), 100);
    reproductor.skip(-500);
    assert.equal(reproductor.getCurrentTime(), 0);
});

test('el volumen se acota y el silencio no lo pierde', () => {
    reproductor.setVolume(5);
    assert.equal(reproductor.getVolume(), 1);
    reproductor.setVolume(0.4);
    assert.equal(reproductor.toggleMute(), true);
    assert.equal(reproductor.audio.volume, 0);
    reproductor.toggleMute();
    assert.equal(reproductor.audio.volume, 0.4);
});

test('recuerda volumen y bucle', () => {
    reproductor.setVolume(0.25);
    reproductor.toggleLoop();
    const otro = new AudioPlayer();
    assert.equal(otro.audio.volume, 0.25);
    assert.equal(otro.audio.loop, true);
});

test('formatea la duración', () => {
    assert.deepEqual([0, 5, 65, 600, NaN, Infinity].map(AudioPlayer.formatTime), ['0:00', '0:05', '1:05', '10:00', '0:00', '0:00']);
});

test('avisa al saltar y al arrancar de verdad', () => {
    let avisos = 0;
    reproductor.onPositionChange = () => avisos++;
    reproductor.audio.emitir('seeked');
    reproductor.audio.emitir('playing');
    assert.equal(avisos, 2);
});
