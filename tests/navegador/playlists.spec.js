const { test, expect, playlist } = require('../ayudas/app');

const nombres = (page) => page.locator('.song-name');
const fila    = (page, nombre) => page.locator(`.song-row[data-path="${nombre}.wav"]`);

test('crear, renombrar y eliminar una playlist, y que se conserve al recargar', async ({ page, abrirApp, usuario }) => {
    const guardadas = async () => (await usuario.get('/api/campaigns')).datos.campaigns.map(c => c.name);
    const enLista   = page.locator('.campaign-item-name');

    await abrirApp();
    await page.click('#btn-new-campaign');
    await page.keyboard.type('Taberna');
    await page.keyboard.press('Enter');
    await expect(page.locator('#campaign-title')).toHaveText('Taberna');
    await expect.poll(guardadas).toEqual(['Taberna']);

    await page.reload();
    await expect(enLista).toHaveText(['Taberna']);
    await page.hover('.campaign-item');
    await page.click('.btn-rename');
    await page.keyboard.type('Posada');
    await page.keyboard.press('Enter');
    await expect.poll(guardadas).toEqual(['Posada']);

    page.on('dialog', d => d.accept());
    await page.hover('.campaign-item');
    await page.click('.btn-delete');
    await expect(enLista).toHaveCount(0);
    await expect.poll(guardadas).toEqual([]);
});

test('los nombres con comillas o HTML se muestran tal cual', async ({ page, abrirApp }) => {
    const raro = 'El "Dragón" <img src=x onerror="throw 1"> & \'Cía\'';
    await abrirApp({ campaigns: [playlist(raro, [raro])] });
    await expect(page.locator('.campaign-item-name')).toHaveText(raro);
    await expect(page.locator('.campaign-item-name')).toHaveAttribute('title', raro);
    await expect(nombres(page)).toHaveAttribute('title', raro);

    // El path viaja en un atributo: si se corta en las comillas, los botones no hacen nada
    await page.click('.btn-add-queue');
    await expect(page.locator('.chip-name')).toHaveText(raro);
});

test('buscar filtra por nombre y por descripción', async ({ page, abrirApp }) => {
    const p = playlist('Taberna', ['Batalla', 'Bosque', 'Puerto']);
    p.tracks[2].description = 'para el combate naval';
    await abrirApp({ campaigns: [p] });
    await page.fill('#search-input', 'BOS');
    await expect(nombres(page)).toHaveText(['Bosque']);
    await page.fill('#search-input', 'combate');
    await expect(nombres(page)).toHaveText(['Puerto']);
    await expect(page.locator('#library-stats')).toHaveText('1 de 3 canciones');
    await page.fill('#search-input', 'nada');
    await expect(page.locator('#song-library')).toContainText('Sin resultados');
});

test('la descripción se edita en la tabla y se guarda', async ({ page, abrirApp, usuario }) => {
    await abrirApp({ campaigns: [playlist('Taberna', ['a'])] });
    await page.click('.description-cell');
    await page.keyboard.type('Llegada al pueblo');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await usuario.get('/api/campaigns')).datos.campaigns[0].tracks[0].description)
        .toBe('Llegada al pueblo');
});

test('crear un tag desde una canción y filtrar por él', async ({ page, abrirApp }) => {
    await abrirApp({ campaigns: [playlist('Taberna', ['a', 'b'])] });
    await fila(page, 'b').locator('.btn-add-tag').click();
    await page.fill('.tag-picker-input', 'Calma');
    await page.press('.tag-picker-input', 'Enter');
    await expect(fila(page, 'b').locator('.tag-pill')).toHaveText('Calma');

    await page.click('.tag-chip');
    await expect(nombres(page)).toHaveText(['b']);
    await page.click('#btn-clear-tag-filter');
    await expect(nombres(page)).toHaveText(['a', 'b']);
});

test('selección múltiple: rango con Shift, encolar y eliminar', async ({ page, abrirApp }) => {
    await abrirApp({ campaigns: [playlist('Taberna', ['a', 'b', 'c', 'd'])] });
    await fila(page, 'a').locator('.col-num').click();
    await fila(page, 'c').locator('.col-num').click({ modifiers: ['Shift'] });
    await expect(page.locator('.selection-count').first()).toHaveText('3 seleccionadas');
    await fila(page, 'b').locator('.col-num').click({ modifiers: ['Control'] });
    await page.click('#btn-sel-queue');
    await expect(page.locator('.chip-name')).toHaveText(['a', 'c']);

    await fila(page, 'a').locator('.col-num').click();
    await fila(page, 'c').locator('.col-num').click({ modifiers: ['Control'] });
    page.on('dialog', d => d.accept());
    await page.click('#btn-sel-delete');
    await expect(nombres(page)).toHaveText(['b', 'd']);
    await expect(page.locator('.queue-chip')).toHaveCount(0);
});

test('arrastrar una canción: a la cola, a otra posición y a otra playlist', async ({ page, abrirApp }) => {
    await abrirApp({ campaigns: [playlist('Taberna', ['a', 'b', 'c']), playlist('Combate')] });
    await fila(page, 'a').dragTo(page.locator('#queue-bar'));
    await expect(page.locator('.chip-name')).toHaveText(['a']);

    const alto = (await fila(page, 'c').boundingBox()).height;
    await fila(page, 'a').dragTo(fila(page, 'c'), { targetPosition: { x: 60, y: alto - 4 } });
    await expect(nombres(page)).toHaveText(['b', 'c', 'a']);

    const combate = page.locator('.campaign-item', { hasText: 'Combate' });
    await fila(page, 'b').dragTo(combate);
    await expect(combate.locator('.campaign-track-count')).toHaveText('1 canciones');
    await expect(nombres(page)).toHaveCount(3);

    // Con Shift, mover. Se pulsa con el arrastre ya empezado: antes, Chromium no lo inicia
    const destino = await combate.boundingBox();
    await fila(page, 'c').locator('.col-num').hover();
    await page.mouse.down();
    await page.mouse.move(destino.x + 40, destino.y + 10, { steps: 4 });
    await page.keyboard.down('Shift');
    await page.mouse.move(destino.x + 50, destino.y + 12, { steps: 2 });
    await page.mouse.up();
    await page.keyboard.up('Shift');
    await expect(combate.locator('.campaign-track-count')).toHaveText('2 canciones');
    await expect(nombres(page)).toHaveText(['b', 'a']);
});
