const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { cargarClase } = require('../ayudas/navegador-falso');

const pistas = (...nombres) => nombres.map(n => ({ path: n + '.mp3', name: n, folder: 'Música' }));
const orden  = () => cola.getTracks().map(t => t.name).join('');

let Playlist, entorno, cola;
beforeEach(() => {
    ({ Playlist, entorno } = cargarClase('playlist.js', 'Playlist'));
    cola = new Playlist();
    cola.addTracks(pistas('a', 'b', 'c', 'd'));
});

test('no admite canciones repetidas al añadir', () => {
    assert.equal(cola.addTrack(pistas('a')[0]), false);
    assert.equal(cola.addTrack(pistas('e')[0]), true);
    cola.addTracks(pistas('b', 'f'), false);
    assert.equal(orden(), 'abcdef');
});

test('reproducir avisa con la pista y su posición', () => {
    const avisos = [];
    cola.onTrackChange = (pista, i) => avisos.push([pista.name, i]);
    cola.playTrack(2);
    assert.deepEqual(avisos, [['c', 2]]);
    assert.equal(cola.playTrack(9), null);
    assert.equal(cola.getCurrentTrack().name, 'c');
});

test('manual: «siguiente» avanza hasta el final, pero al acabar una pista no sigue sola', () => {
    cola.playTrack(2);
    assert.equal(cola.onTrackEnded(), null);
    assert.equal(cola.next().name, 'd');
    assert.equal(cola.next(), null);
    assert.equal(cola.getCurrentTrack().name, 'd');
});

test('secuencial: sigue sola y vuelve al principio', () => {
    cola.setMode('sequential');
    cola.playTrack(2);
    assert.equal(cola.onTrackEnded().name, 'd');
    assert.equal(cola.onTrackEnded().name, 'a');
});

test('«anterior» desde la primera va a la última', () => {
    cola.playTrack(0);
    assert.equal(cola.previous().name, 'd');
});

test('aleatorio: suenan todas una vez antes de repetir', () => {
    cola.setMode('shuffle');
    const sonadas = [1, 2, 3, 4].map(() => cola.next().name);
    assert.deepEqual(sonadas.sort(), ['a', 'b', 'c', 'd']);
    assert.ok(cola.next());
});

test('con la cola vacía no hay siguiente ni anterior', () => {
    cola.playTrack(1);
    cola.clear();
    assert.equal(cola.next(), null);
    assert.equal(cola.previous(), null);
    assert.equal(cola.getCurrentTrack(), null);
});

test('quitar pistas no cambia la que está sonando', () => {
    cola.playTrack(2);
    cola.removeTrackByPath('a.mp3');
    assert.equal(cola.getCurrentTrack().name, 'c');
    cola.removeTrackByPath('d.mp3');
    assert.equal(cola.getCurrentTrack().name, 'c');
    cola.removeTrackByPath('c.mp3');
    assert.equal(cola.getCurrentTrack(), null);
    assert.equal(orden(), 'b');
});

test('mover pistas no cambia la que está sonando', () => {
    for (const [desde, hasta, esperado] of [[1, 3, 'acdb'], [0, 3, 'bcda'], [3, 0, 'dabc'], [2, 3, 'abdc']]) {
        cola.addTracks(pistas('a', 'b', 'c', 'd'));
        cola.playTrack(1);
        cola.moveTrack(desde, hasta);
        assert.equal(orden(), esperado);
        assert.equal(cola.getCurrentTrack().name, 'b', `al mover ${desde} → ${hasta}`);
    }
});

test('recuerda el modo de reproducción', () => {
    cola.setMode('shuffle');
    assert.equal(entorno.localStorage.getItem('bardicTunes_playbackMode'), 'shuffle');
    assert.equal(new Playlist().getMode(), 'shuffle');
});
