/**
 * Base de los tests de navegador. Cada test tiene servidor, datos y navegador propios.
 *
 *   const { test, expect, playlist } = require('../ayudas/app');
 *   test('...', async ({ abrirApp }) => {
 *       const page = await abrirApp({ campaigns: [playlist('Taberna', ['a', 'b'])] });
 *   });
 *
 * Opciones: test.use({ admins: ['Admin'] })
 */
const base = require('@playwright/test');
const { arrancarServidor, crearCarpeta, borrarCarpeta } = require('./servidor');
const { crearWav } = require('./audio');

const test = base.test.extend({
    admins: [[], { option: true }],

    /** Servidor con una carpeta de música «Biblioteca»: Batalla.wav, Calma/Bosque.wav y Raros/Jefe #1 al 50%.wav */
    servidor: async ({ admins }, use) => {
        const raiz     = crearCarpeta({
            'Biblioteca/Batalla.wav':             crearWav(5),
            'Biblioteca/Calma/Bosque.wav':        crearWav(5),
            'Biblioteca/Raros/Jefe #1 al 50%.wav': crearWav(5)
        });
        const servidor = await arrancarServidor({ admins, carpetas: [raiz + '/Biblioteca'] });
        await use(servidor);
        await servidor.parar();
        borrarCarpeta(raiz);
    },

    baseURL: async ({ servidor }, use) => use(servidor.url),

    /** Página sin acceso a internet y con un config.js fijo. Falla si la app lanza un error. */
    page: async ({ page, servidor }, use) => {
        await page.route(url => url.origin !== servidor.url, ruta => ruta.abort());
        await page.route('**/config.js', ruta => ruta.fulfill({
            contentType: 'text/javascript',
            body: 'window.MUSIC_CONFIG = { folders: ["sustituida-por-MUSIC_FOLDERS"], settings: {} };'
        }));
        const errores = [];
        page.on('pageerror', e => errores.push(e.stack));
        await use(page);
        base.expect(errores, 'errores de JavaScript en la página').toEqual([]);
    },

    /** Cliente de la API con la sesión del usuario que usa abrirApp(). */
    usuario: async ({ servidor }, use) => use(await servidor.registrar('Volo')),

    /** Abre la app con la sesión iniciada, el tutorial ya visto y los datos indicados. */
    abrirApp: async ({ page, usuario }, use) => use(async ({ cliente = usuario, ...datos } = {}) => {
        const campaigns = datos.campaigns || [];
        await cliente.put('/api/campaigns', {
            campaigns, tutorialSeen: true, activeCampaignId: campaigns[0]?.id || null, ...datos
        });
        await page.goto('/');
        await page.evaluate(([token, nombre]) => {
            localStorage.setItem('bardic-token', token);
            localStorage.setItem('bardic-username', nombre);
        }, [cliente.token, cliente.nombre]);
        await page.reload();
        await base.expect(page.locator('.app-wrapper')).toBeVisible();
        return page;
    })
});

/** Playlist con canciones de mentira (se ven y se ordenan, pero no tienen audio). */
function playlist(nombre, canciones = [], extra = {}) {
    return {
        id: 'id-' + nombre, name: nombre, createdAt: 1, tags: [],
        tracks: canciones.map(c => ({
            path: c + '.wav', name: c, displayName: c, folder: '', description: '', src: '/' + c + '.wav', extension: '.wav', tags: []
        })),
        ...extra
    };
}

/** Fichero para setInputFiles() */
const ficheroWav = (nombre, segundos = 5) => ({ name: nombre, mimeType: 'audio/wav', buffer: crearWav(segundos) });

module.exports = { test, expect: base.expect, playlist, ficheroWav };
