const { test, expect, playlist, ficheroWav } = require('../ayudas/app');

/** Abre la app con una canción y un efecto en bucle, los dos con audio de verdad. */
async function prepararDirector(abrirApp, usuario) {
    const cancion = (await usuario.subir('Posada.wav', { contenido: ficheroWav('x', 60).buffer })).datos;
    const lluvia  = (await usuario.subir('Lluvia.wav', { contenido: ficheroWav('x', 30).buffer, sfx: true })).datos;
    return abrirApp({
        campaigns:    [playlist('Taberna', [], { tracks: [{ ...cancion, tags: [] }] })],
        soundEffects: [{ id: 'l', name: 'Lluvia', icon: '🔔', src: lluvia.src, fileName: lluvia.fileName, volume: 1, loop: true, folderId: null }]
    });
}

async function abrirSala(page) {
    await page.click('#btn-room');
    await page.click('#room-toggle');
    await expect(page.locator('#room-state')).toHaveText('● Abierta');
    const enlace = await page.inputValue('#room-link');
    expect(enlace).toMatch(/\/sala\/[2-9A-Z]{8}$/);
    return enlace;
}

/** Página de un oyente, en un navegador aparte. sonido() cuenta lo que se oye de verdad. */
async function entrar(browser, enlace, nombre) {
    const contexto = await browser.newContext();
    const page     = await contexto.newPage();
    const errores  = [];
    page.on('pageerror', e => errores.push(e.stack));
    await page.route(url => url.origin !== new URL(enlace).origin, r => r.abort());
    await page.addInitScript(() => {
        window.audios = [];
        const Original = window.Audio;
        window.Audio = function(src) { const a = new Original(src); window.audios.push(a); return a; };
    });
    await page.goto(enlace);
    await page.fill('#join-name', nombre);
    await page.click('#btn-join');
    await expect(page.locator('#room-view')).toBeVisible();
    const sonido = () => page.evaluate(() => window.audios
        .filter(a => !a.paused && a.src.includes('/user-music/'))
        .map(a => ({ fichero: a.src.split('/').pop(), segundo: a.currentTime })));
    return { page, sonido, errores, nombres: async () => (await sonido()).map(s => s.fichero), cerrar: () => contexto.close() };
}

const segundoDe = (page) => page.locator('#time-current').textContent()
    .then(t => t.split(':').reduce((m, s) => m * 60 + Number(s), 0));

test('el oyente oye lo mismo que pone quien dirige', async ({ page, abrirApp, usuario, browser }) => {
    await prepararDirector(abrirApp, usuario);
    const enlace = await abrirSala(page);
    const oyente = await entrar(browser, enlace, 'Lía <b>');
    await expect(oyente.page.locator('#room-host')).toHaveText('Volo');
    await expect(oyente.page.locator('#room-status')).toHaveText('Esperando a que suene algo...');

    await expect(page.locator('#room-listeners li')).toHaveText(['Lía <b>'], { timeout: 8000 });
    await expect(page.locator('#room-count')).toHaveText('1');
    await page.click('#room-close');

    await page.locator('.song-row .col-num').dblclick();
    await expect(oyente.page.locator('#room-title')).toHaveText('Posada');
    await expect.poll(oyente.nombres).toEqual(['Posada.wav']);

    // Salto a mitad de canción
    const barra = await page.locator('#progress-bar').boundingBox();
    await page.locator('#progress-bar').click({ position: { x: barra.width / 2, y: barra.height / 2 } });
    await expect.poll(async () => Math.abs((await oyente.sonido())[0].segundo - await segundoDe(page))).toBeLessThan(2);
    expect((await oyente.sonido())[0].segundo).toBeGreaterThan(25);

    // Quien llega ahora entra en el mismo punto
    const tardio = await entrar(browser, enlace, 'Bram');
    await expect.poll(async () => (await tardio.sonido())[0]?.segundo).toBeGreaterThan(25);
    await tardio.cerrar();

    // Efecto en bucle, encendido y apagado
    await page.click('#btn-sfx');
    await page.click('.sfx-pad');
    await expect.poll(oyente.nombres).toEqual(['Posada.wav', 'Lluvia.wav']);
    await page.click('#sfx-stop-all');
    await expect.poll(oyente.nombres).toEqual(['Posada.wav']);

    await page.click('#btn-play');
    await expect(oyente.page.locator('#room-status')).toHaveText('En pausa');
    await expect.poll(oyente.nombres).toEqual([]);
    expect(oyente.errores).toEqual([]);
    await oyente.cerrar();
});

test('la sala se cierra, se reabre y sobrevive a una recarga', async ({ page, abrirApp, usuario, browser }) => {
    await prepararDirector(abrirApp, usuario);
    const oyente = await entrar(browser, await abrirSala(page), 'Lía');
    await page.click('#room-close');
    await page.locator('.song-row .col-num').dblclick();
    await expect.poll(oyente.nombres).toEqual(['Posada.wav']);

    await page.click('#btn-room');
    await page.click('#room-toggle');
    await expect(oyente.page.locator('#room-status')).toContainText('La sala está cerrada');
    await expect.poll(oyente.nombres).toEqual([]);
    await page.click('#room-toggle');
    await expect.poll(oyente.nombres).toEqual(['Posada.wav']);

    // Al recargar, la música se para también en la sala, que sigue abierta
    await page.reload();
    await expect(page.locator('#btn-room')).toHaveClass(/active/);
    await expect.poll(oyente.nombres).toEqual([]);
    await page.locator('.song-row .col-num').dblclick();
    await expect.poll(oyente.nombres).toEqual(['Posada.wav']);
    await oyente.cerrar();
});

test('con otro enlace los oyentes salen, y el antiguo ya no sirve', async ({ page, abrirApp, usuario, browser }) => {
    await prepararDirector(abrirApp, usuario);
    const antiguo = await abrirSala(page);
    const oyente  = await entrar(browser, antiguo, 'Lía');
    page.on('dialog', d => d.accept());
    await page.click('#room-renew');
    await expect(page.locator('#room-link')).not.toHaveValue(antiguo);
    await expect(oyente.page.locator('#join-error')).toContainText('ha cambiado');

    const nuevo = (await page.inputValue('#room-link')).split('/').pop();
    await oyente.page.goto(antiguo);
    await expect(oyente.page.locator('#join-error')).toContainText('no existe');
    await oyente.page.fill('#join-code', nuevo.toLowerCase());
    await oyente.page.click('#btn-join');
    await expect(oyente.page.locator('#room-host')).toHaveText('Volo');
    await oyente.cerrar();
});

test('sin HTTPS el enlace también se copia', async ({ page, abrirApp }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: undefined });
        document.addEventListener('copy', () => { window.copiado = String(document.activeElement.value); });
    });
    await abrirApp();
    const enlace = await abrirSala(page);
    await page.click('#room-copy');
    await expect(page.locator('.toast')).toHaveText('Enlace copiado');
    expect(await page.evaluate(() => window.copiado)).toBe(enlace);
});

test('desde el login se llega a la página de oyente', async ({ page }) => {
    await page.goto('/');
    await page.click('text=Unirse a una sala');
    await expect(page.locator('#join-code')).toBeVisible();
});
