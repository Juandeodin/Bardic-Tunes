const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { cargarClase } = require('../ayudas/navegador-falso');

let RoomHost, entorno, sala, cambios, suena;
beforeEach((t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    ({ RoomHost, entorno } = cargarClase('roomHost.js', 'RoomHost'));
    entorno.responder = () => ({ datos: { code: 'ABCD2345', listeners: ['Lía'] } });
    suena = 'a';
    cambios = 0;
    sala = nuevaSala();
});

function nuevaSala() {
    const nueva = new RoomHost();
    nueva.setToken('t0k3n');
    nueva.getState = () => ({ music: suena, voices: [] });
    nueva.onChange = () => cambios++;
    return nueva;
}

const envios = () => entorno.peticiones.filter(p => p.metodo === 'PUT').map(p => p.cuerpo);

test('al abrir toma el relevo, publica y conoce a los oyentes', async () => {
    await sala.open();
    const [peticion] = entorno.peticiones;
    assert.equal(peticion.cabeceras.Authorization, 'Bearer t0k3n');
    assert.equal(peticion.cuerpo.takeOver, true);
    assert.deepEqual(peticion.cuerpo.state, { music: 'a', voices: [] });
    assert.deepEqual([sala.isOpen, sala.code, sala.listeners], [true, 'ABCD2345', ['Lía']]);
    assert.ok(cambios > 0);

    await sala.publish();
    assert.equal(envios()[1].takeOver, false);
    assert.equal(envios()[1].session, envios()[0].session);
    assert.ok(envios()[1].seq > envios()[0].seq);
});

test('cerrada no publica nada', async () => {
    await sala.publish();
    sala.leave();
    assert.equal(entorno.peticiones.length, 0);
});

test('los cambios durante un envío se agrupan en uno con lo último', async () => {
    await sala.open();
    suena = 'b'; sala.publish();
    suena = 'c'; sala.publish();
    suena = 'd';
    await sala.publish();
    assert.deepEqual(envios().map(e => e.state.music), ['a', 'b', 'd']);
});

test('publica cada pocos segundos, y se recupera de un corte', async (t) => {
    await sala.open();
    entorno.responder = () => { throw new Error('sin red'); };
    t.mock.timers.tick(RoomHost.HEARTBEAT_MS);
    await sala.publish();
    assert.deepEqual([sala.isOpen, sala.connected], [true, false]);
    entorno.responder = () => ({ datos: { code: 'ABCD2345', listeners: [] } });
    const antes = envios().length;
    t.mock.timers.tick(RoomHost.HEARTBEAT_MS);
    assert.equal(envios().length, antes + 1);
    await sala.publish();
    assert.equal(sala.connected, true);
});

test('si emite otra pestaña, deja de emitir y avisa', async (t) => {
    const avisos = [];
    sala.onLost = (m) => avisos.push(m);
    await sala.open();
    entorno.responder = () => ({ status: 409, datos: { error: 'otra pestaña' } });
    await sala.publish();
    assert.deepEqual([sala.isOpen, avisos], [false, ['otra pestaña']]);
    const antes = entorno.peticiones.length;
    t.mock.timers.tick(RoomHost.HEARTBEAT_MS * 3);
    assert.equal(entorno.peticiones.length, antes);
});

test('cerrar espera al envío en curso, que si no la reabriría', async () => {
    await sala.open();
    let soltar;
    entorno.responder = (p) => p.metodo === 'PUT' ? new Promise(r => { soltar = () => r({ datos: {} }); }) : {};
    sala.publish();
    const cierre = sala.close();
    await new Promise(r => setImmediate(r));
    assert.equal(entorno.peticiones.at(-1).metodo, 'PUT');
    soltar();
    await cierre;
    assert.equal(entorno.peticiones.at(-1).metodo, 'DELETE');
});

test('tras recargar la página sigue abierta solo si lo estaba', async () => {
    await nuevaSala().resume();
    assert.equal(entorno.peticiones.length, 0);
    await sala.open();
    const recargada = nuevaSala();
    await recargada.resume();
    assert.equal(recargada.isOpen, true);
    await recargada.close();
    const otra = nuevaSala();
    await otra.resume();
    assert.equal(otra.isOpen, false);
});

test('al salir de la página publica silencio', async () => {
    await sala.open();
    sala.leave();
    assert.deepEqual(envios().at(-1).state, { music: null, voices: [] });
});
