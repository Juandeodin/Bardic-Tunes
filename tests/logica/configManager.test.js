const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { cargarClase } = require('../ayudas/navegador-falso');

let ConfigManager, entorno;
beforeEach(() => {
    ({ ConfigManager, entorno } = cargarClase('configManager.js', 'ConfigManager'));
    entorno.window.MUSIC_CONFIG = { folders: ['D:/Local'], settings: {} };
});

/** Simula el servidor: carpetas de MUSIC_FOLDERS y una canción por carpeta. */
function simularServidor(carpetasEnv, carpetaRota = null) {
    entorno.responder = ({ ruta }) => {
        if (ruta === '/api/server-config') return { datos: { folders: carpetasEnv } };
        const carpeta = new URL(ruta, 'http://x').searchParams.get('folder');
        if (carpeta === carpetaRota) return { status: 404, datos: { error: 'Carpeta no encontrada' } };
        return { datos: { files: [{ path: carpeta + '/a.mp3' }] } };
    };
}

test('MUSIC_FOLDERS tiene prioridad sobre config.js', async () => {
    simularServidor(['/app/music']);
    const ficheros = await new ConfigManager().loadAllFolders();
    assert.deepEqual(ficheros.map(f => f.path), ['/app/music/a.mp3']);
    assert.equal(ficheros[0].isFromServer, true);
});

test('sin MUSIC_FOLDERS usa las carpetas de config.js', async () => {
    simularServidor([]);
    assert.deepEqual((await new ConfigManager().loadAllFolders()).map(f => f.path), ['D:/Local/a.mp3']);
});

test('una carpeta que falla no impide cargar las demás', async () => {
    simularServidor(['/rota', '/buena'], '/rota');
    const gestor  = new ConfigManager();
    const errores = [];
    gestor.onLoadError = (carpeta, e) => errores.push([carpeta, e.message]);
    assert.deepEqual((await gestor.loadAllFolders()).map(f => f.path), ['/buena/a.mp3']);
    assert.deepEqual(errores, [['/rota', 'Carpeta no encontrada']]);
});
