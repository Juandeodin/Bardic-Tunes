const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs     = require('node:fs');
const path   = require('node:path');
const { arrancarServidor } = require('../ayudas/servidor');
const { crearWav } = require('../ayudas/audio');

let servidor;
before(async () => { servidor = await arrancarServidor(); });
after(() => servidor.parar());

test('una canción subida se lista y se descarga idéntica', async () => {
    const usuario   = await servidor.registrar('Lista');
    const contenido = crearWav(0.5);
    const r = await usuario.subir('01 - Canción élfica #1.wav', { contenido });
    assert.equal(r.status, 200);
    assert.equal(r.datos.name, 'Canción élfica #1');
    assert.equal(r.datos.path, 'Mis canciones importadas/01 - Canción élfica #1.wav');

    assert.deepEqual((await usuario.get('/api/my-uploads')).datos.files, [r.datos]);
    assert.deepEqual((await servidor.pedir('GET', r.datos.src)).datos, contenido);
});

test('rechaza formatos que no son de audio', async () => {
    const usuario = await servidor.registrar('Formatos');
    for (const nombre of ['virus.exe', 'pagina.html', 'sin-extension', '']) {
        assert.equal((await usuario.subir(nombre)).status, 400, nombre);
    }
});

test('un nombre con ruta no escapa de la carpeta del usuario', async () => {
    const usuario = await servidor.registrar('Escapista');
    const r = await usuario.subir('../../fuera.wav');
    assert.equal(r.datos.fileName, 'fuera.wav');
    assert.ok(fs.existsSync(path.join(servidor.dirDatos, 'uploads', 'Escapista', 'fuera.wav')));
    assert.ok(!fs.existsSync(path.join(servidor.dirDatos, 'fuera.wav')));
});

test('repetir una canción la sustituye; repetir un efecto crea otro', async () => {
    const usuario = await servidor.registrar('Repetidor');
    await usuario.subir('tema.wav');
    await usuario.subir('tema.wav');
    assert.equal((await usuario.get('/api/my-uploads')).datos.files.length, 1);

    const uno = await usuario.subir('trueno.wav', { sfx: true });
    const dos = await usuario.subir('trueno.wav', { sfx: true });
    assert.equal(uno.datos.fileName, 'trueno.wav');
    assert.equal(dos.datos.fileName, 'trueno (2).wav');
    assert.equal((await servidor.pedir('GET', dos.datos.src)).status, 200);
});

test('los efectos no aparecen entre las canciones', async () => {
    const usuario = await servidor.registrar('Separado');
    await usuario.subir('puerta.wav', { sfx: true });
    assert.deepEqual((await usuario.get('/api/my-uploads')).datos.files, []);
});

test('borrar quita solo el fichero propio y del tipo indicado', async () => {
    const ana   = await servidor.registrar('Ana');
    const berto = await servidor.registrar('Berto');
    const cancion = await ana.subir('tema.wav');
    const efecto  = await ana.subir('tema.wav', { sfx: true });
    const estado  = async (r) => (await servidor.pedir('GET', r.datos.src)).status;

    await berto.borrar('/api/upload?file=tema.wav');
    await berto.borrar('/api/upload?file=' + encodeURIComponent('../Ana/tema.wav'));
    assert.equal(await estado(cancion), 200);

    assert.equal((await ana.borrar('/api/upload?file=tema.wav&type=sfx')).status, 200);
    assert.equal(await estado(efecto), 404);
    assert.equal(await estado(cancion), 200);

    await ana.borrar('/api/upload?file=tema.wav');
    assert.equal(await estado(cancion), 404);
    assert.equal((await ana.borrar('/api/upload')).status, 400);
});
