const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs     = require('node:fs');
const path   = require('node:path');
const { arrancarServidor, CONTRASENA } = require('../ayudas/servidor');

let servidor;
before(async () => { servidor = await arrancarServidor(); });
after(() => servidor.parar());

const registrar = (username, password) => servidor.pedir('POST', '/api/auth/register', { username, password });
const entrar    = (username, password) => servidor.pedir('POST', '/api/auth/login', { username, password });

test('registrarse da una sesión válida y no guarda la contraseña en claro', async () => {
    const r = await registrar('  Elminster ', CONTRASENA);
    assert.equal(r.status, 200);
    assert.equal(r.datos.username, 'Elminster');

    const datos = await servidor.pedir('GET', '/api/campaigns', undefined, { Authorization: 'Bearer ' + r.datos.token });
    assert.equal(datos.status, 200);

    const guardado = fs.readFileSync(path.join(servidor.dirDatos, 'users.json'), 'utf8');
    assert.ok(guardado.includes('Elminster'));
    assert.ok(!guardado.includes(CONTRASENA));
});

test('el registro rechaza datos inválidos', async () => {
    const casos = [
        ['', CONTRASENA], ['Drizzt', ''], ['ab', CONTRASENA], ['a'.repeat(31), CONTRASENA],
        ['<script>', CONTRASENA], ['../otro', CONTRASENA], ['Drizzt', '12345']
    ];
    for (const [nombre, contrasena] of casos) {
        assert.equal((await registrar(nombre, contrasena)).status, 400, JSON.stringify([nombre, contrasena]));
    }
});

test('admite tildes, eñes y espacios en el nombre', async () => {
    assert.equal((await registrar('Íñigo de Peñaranda', CONTRASENA)).status, 200);
});

test('no se puede repetir un nombre, aunque cambien las mayúsculas', async () => {
    await servidor.registrar('Volo');
    assert.equal((await registrar('VOLO', CONTRASENA)).status, 409);
});

test('iniciar sesión funciona sin distinguir mayúsculas en el nombre', async () => {
    await servidor.registrar('Minsc');
    const r = await entrar('minsc', CONTRASENA);
    assert.equal(r.status, 200);
    assert.equal(r.datos.username, 'Minsc');
    assert.ok(r.datos.token);
});

test('el error es el mismo si falla el usuario o la contraseña', async () => {
    await servidor.registrar('Jaheira');
    const mala      = await entrar('Jaheira', 'incorrecta');
    const noExiste  = await entrar('Nadie', CONTRASENA);
    assert.equal(mala.status, 401);
    assert.deepEqual(noExiste, mala);
    assert.equal((await entrar('Jaheira', '')).status, 400);
});

test('credenciales que no son texto se rechazan sin tumbar el servidor', { timeout: 10000 }, async () => {
    for (const [nombre, contrasena] of [[123, CONTRASENA], ['Khelben', 1234567], [{}, []], ['Khelben', { length: 9 }]]) {
        const opciones = { signal: AbortSignal.timeout(2000), method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: nombre, password: contrasena }) };
        assert.equal((await fetch(servidor.url + '/api/auth/register', opciones)).status, 400);
        assert.equal((await fetch(servidor.url + '/api/auth/login', opciones)).status, 400);
    }
    assert.ok(servidor.sigueVivo());
});

test('sin sesión válida, la API responde 401', async () => {
    const rutas = [
        ['GET', '/api/campaigns'], ['PUT', '/api/campaigns'], ['GET', '/api/my-uploads'],
        ['POST', '/api/upload'], ['DELETE', '/api/upload?file=a.mp3'], ['GET', '/api/example'], ['POST', '/api/example']
    ];
    for (const [metodo, ruta] of rutas) {
        assert.equal((await servidor.pedir(metodo, ruta)).status, 401, metodo + ' ' + ruta);
        const falso = await servidor.pedir(metodo, ruta, undefined, { Authorization: 'Bearer falso' });
        assert.equal(falso.status, 401, metodo + ' ' + ruta + ' con token falso');
    }
});
