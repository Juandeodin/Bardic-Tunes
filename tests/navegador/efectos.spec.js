const { test, expect, ficheroWav } = require('../ayudas/app');

const pad = (page, nombre) => page.locator('.sfx-pad', { hasText: nombre });

test('subir, lanzar, poner en bucle, parar y borrar efectos', async ({ page, abrirApp, usuario }) => {
    await abrirApp();
    await page.click('#btn-sfx');
    await page.setInputFiles('#sfx-files-input', [ficheroWav('Trueno.wav'), ficheroWav('Lluvia.wav')]);
    await expect(page.locator('.sfx-pad-name')).toHaveText(['Trueno', 'Lluvia']);

    await pad(page, 'Trueno').click();
    await expect(pad(page, 'Trueno')).toHaveClass(/playing/);
    await expect(page.locator('#sfx-count')).toHaveText('1');
    await page.click('#sfx-stop-all');
    await expect(pad(page, 'Trueno')).not.toHaveClass(/playing/);

    await pad(page, 'Lluvia').hover();
    await pad(page, 'Lluvia').locator('.sfx-pad-edit').click();
    await page.check('.sfx-loop');
    await page.keyboard.press('Escape');
    await pad(page, 'Lluvia').click();
    await expect(pad(page, 'Lluvia')).toHaveClass(/playing/);
    await pad(page, 'Lluvia').click();
    await expect(pad(page, 'Lluvia')).not.toHaveClass(/playing/);

    page.on('dialog', d => d.accept());
    await pad(page, 'Trueno').click({ modifiers: ['Control'] });
    await page.click('#sfx-selection-bar .btn-sel-delete');
    await expect(page.locator('.sfx-pad-name')).toHaveText(['Lluvia']);
    await expect.poll(async () => (await usuario.get('/api/campaigns')).datos.soundEffects.map(s => [s.name, s.loop]))
        .toEqual([['Lluvia', true]]);
});

test('organizar efectos en carpetas arrastrándolos', async ({ page, abrirApp }) => {
    const efecto = (nombre) => ({ id: nombre, name: nombre, icon: '🔔', src: '/x.wav', fileName: 'x.wav', volume: 1, loop: false, folderId: null });
    await abrirApp({ soundEffects: [efecto('Trueno'), efecto('Puerta')] });
    await page.keyboard.press('e');
    await page.click('#sfx-folders .btn-new-tag');
    await page.keyboard.type('Clima');
    await page.keyboard.press('Enter');
    await expect(page.locator('#sfx-grid')).toContainText('Carpeta vacía');

    await page.locator('.sfx-folder-open', { hasText: 'Todos' }).click();
    const clima = page.locator('.sfx-folder', { hasText: 'Clima' });
    await pad(page, 'Trueno').dragTo(clima);
    await expect(clima.locator('.sfx-folder-count')).toHaveText('1');
    await clima.locator('.sfx-folder-open').click();
    await expect(page.locator('.sfx-pad-name')).toHaveText(['Trueno']);

    // Al eliminar la carpeta, el efecto se conserva
    page.on('dialog', d => d.accept());
    await page.click('.sfx-folder-delete');
    await expect(page.locator('.sfx-pad-name')).toHaveText(['Trueno', 'Puerta']);
});
