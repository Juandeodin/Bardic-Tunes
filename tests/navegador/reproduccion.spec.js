const { test, expect, playlist, ficheroWav } = require('../ayudas/app');

const fichero = (page, path) => page.locator(`.tree-file[data-file-path="${path}"]`);

async function comprobarQueSuena(page, titulo) {
    await expect(page.locator('#track-title')).toHaveText(titulo);
    await expect(page.locator('#btn-play')).toHaveAttribute('title', /Pausar/);
    await expect(page.locator('#time-duration')).toHaveText('0:05');
}

test('una canción subida suena, y vuelve a sonar tras recargar', async ({ page, abrirApp }) => {
    await abrirApp({ campaigns: [playlist('Taberna')] });
    await page.click('#btn-add-songs');
    await page.setInputFiles('#modal-files-input', ficheroWav('01 - Posada.wav'));
    await expect(page.locator('#modal-hint')).toContainText('1 canción(es) subidas');

    await page.click('.tree-folder:has(> .tree-folder-header:has-text("Mis canciones importadas")) .tree-folder-name');
    const subida = fichero(page, 'Mis canciones importadas/01 - Posada.wav');
    await subida.hover();
    await subida.locator('.btn-add-track').click();
    await page.click('#modal-close');

    await page.locator('.song-row .col-num').dblclick();
    await comprobarQueSuena(page, 'Posada');

    await page.reload();
    await page.locator('.song-row .col-num').dblclick();
    await comprobarQueSuena(page, 'Posada');
});

test('las canciones de las carpetas del servidor se añaden y suenan', async ({ page, abrirApp }) => {
    await abrirApp({ campaigns: [playlist('Taberna')] });
    await page.click('#btn-add-songs');
    await page.click('.tree-folder-name:text-is("Biblioteca")');
    await page.click('.tree-folder-name:text-is("Calma")');
    const bosque = fichero(page, 'Biblioteca/Calma/Bosque.wav');
    await bosque.hover();
    await bosque.locator('.btn-add-track').click();
    await page.click('#modal-close');
    await page.locator('.song-row .col-num').dblclick();
    await comprobarQueSuena(page, 'Bosque');

    // Al renombrarla cambia también en el reproductor, y se mantiene al volver a ponerla
    await page.hover('.song-row');
    await page.click('.btn-rename-track');
    await page.keyboard.type('Claro del bosque');
    await page.keyboard.press('Enter');
    await comprobarQueSuena(page, 'Claro del bosque');
    await page.reload();
    await page.locator('.song-row .col-num').dblclick();
    await comprobarQueSuena(page, 'Claro del bosque');
});

test('una canción con # y % suena, también si se guardó con la URL antigua sin codificar', async ({ page, abrirApp, usuario }) => {
    const { folders } = (await usuario.get('/api/server-config')).datos;
    const { files }   = (await usuario.get('/api/files?folder=' + encodeURIComponent(folders[0]))).datos;
    const nueva       = { ...files.find(f => f.name === 'Jefe #1 al 50%'), tags: [] };
    const alias       = nueva.src.split('/')[2];
    const antigua     = { ...nueva, src: '/absolute-music/' + alias + '/Raros/Jefe #1 al 50%.wav' };

    for (const pista of [nueva, antigua]) {
        await abrirApp({ campaigns: [playlist('Taberna', [], { tracks: [pista] })] });
        await page.click('#btn-add-songs');   // espera a que estén cargadas las carpetas
        await expect(page.locator('.tree-folder-name:text-is("Biblioteca")')).toBeVisible();
        await page.click('#modal-close');
        await page.locator('.song-row .col-num').dblclick();
        await comprobarQueSuena(page, 'Jefe #1 al 50%');
    }
});

test('controles: pausa, siguiente y paso automático en modo secuencial', async ({ page, abrirApp, usuario }) => {
    const pistas = [];
    for (const nombre of ['a.wav', 'b.wav']) {
        pistas.push({ ...(await usuario.subir(nombre, { contenido: ficheroWav(nombre).buffer })).datos, tags: [] });
    }
    await abrirApp({ campaigns: [playlist('Taberna', [], { tracks: pistas })] });
    await page.selectOption('#playback-mode', 'sequential');
    for (const i of [0, 1]) {
        await page.locator('.song-row .col-num').nth(i).click();
        await page.click('#btn-sel-queue');
    }

    await page.click('#btn-play');
    await comprobarQueSuena(page, 'a');
    await page.click('#btn-play');
    await expect(page.locator('#btn-play')).toHaveAttribute('title', /Reproducir/);

    await page.click('#btn-next');
    await comprobarQueSuena(page, 'b');
    // Casi al final de «b»: al terminar vuelve sola a «a»
    const barra = await page.locator('#progress-bar').boundingBox();
    await page.locator('#progress-bar').click({ position: { x: barra.width * 0.95, y: barra.height / 2 } });
    await comprobarQueSuena(page, 'a');
});
