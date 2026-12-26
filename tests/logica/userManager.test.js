const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { cargarClase } = require('../ayudas/navegador-falso');

let UserManager, entorno;
beforeEach(() => { ({ UserManager, entorno } = cargarClase('userManager.js', 'UserManager')); });

test('iniciar sesión la guarda para la próxima visita', async () => {
    entorno.responder = () => ({ datos: { token: 'abc', username: 'Volo' } });
    const usuario = new UserManager();
    assert.equal(usuario.isLoggedIn(), false);
    await usuario.login('volo', 'secreta');
    assert.deepEqual(entorno.peticiones[0].cuerpo, { username: 'volo', password: 'secreta' });

    const otraVisita = new UserManager();
    assert.equal(otraVisita.getToken(), 'abc');
    assert.equal(otraVisita.getUsername(), 'Volo');
});

test('si falla, muestra el mensaje del servidor y no abre sesión', async () => {
    entorno.responder = () => ({ status: 409, datos: { error: 'Ese nombre ya existe' } });
    const usuario = new UserManager();
    await assert.rejects(usuario.register('volo', 'secreta'), /Ese nombre ya existe/);
    await assert.rejects(usuario.login('volo', 'secreta'), /Ese nombre ya existe/);
    assert.equal(usuario.isLoggedIn(), false);
});

test('cerrar sesión la borra y recarga la página', async () => {
    entorno.responder = () => ({ datos: { token: 'abc', username: 'Volo' } });
    const usuario = new UserManager();
    await usuario.login('volo', 'secreta');
    usuario.logout();
    assert.equal(new UserManager().isLoggedIn(), false);
    assert.equal(entorno.window.location.recargas, 1);
});
