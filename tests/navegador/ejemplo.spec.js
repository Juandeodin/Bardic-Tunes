const { test, expect, playlist, ficheroWav } = require('../ayudas/app');
const { CONTRASENA } = require('../ayudas/servidor');

test.use({ admins: ['Admin'] });

test('el admin publica el ejemplo y una cuenta nueva empieza con él', async ({ page, abrirApp, servidor }) => {
    const admin   = await servidor.registrar('Admin');
    const cancion = (await admin.subir('Posada.wav', { contenido: ficheroWav('x').buffer })).datos;
    await abrirApp({ cliente: admin, campaigns: [playlist('Taberna', [], { tracks: [{ ...cancion, tags: [] }] })] });
    await expect(page.locator('#admin-badge')).toBeVisible();

    page.on('dialog', d => d.accept());
    await page.click('#btn-example');
    await expect(page.locator('.toast')).toHaveText('Ejemplo publicado: 1 playlist, 1 canción y 0 efectos');

    await page.click('#btn-logout');
    await page.click('#show-register');
    await page.fill('#reg-username', 'Aprendiz');
    await page.fill('#reg-password', CONTRASENA);
    await page.fill('#reg-password2', CONTRASENA);
    await page.click('#btn-register');
    await expect(page.locator('#admin-badge')).toBeHidden();
    await expect(page.locator('.campaign-item-name')).toHaveText(['Taberna']);
    await page.click('.tutorial-skip');

    await page.locator('.song-row .col-num').dblclick();
    await expect(page.locator('#track-title')).toHaveText('Posada');

    await page.click('#btn-example');
    await expect(page.locator('.toast').last()).toHaveText('Ya tienes todo el contenido de ejemplo');
    await expect(page.locator('.campaign-item')).toHaveCount(1);

    // El admin añade una canción y vuelve a publicar: el mismo botón actualiza la copia
    const otra = (await admin.subir('Taberna.wav', { contenido: ficheroWav('y', 6).buffer })).datos;
    await admin.put('/api/campaigns', { campaigns: [playlist('Taberna', [], { tracks: [cancion, otra].map(t => ({ ...t, tags: [] })) })] });
    await admin.post('/api/example');
    await page.click('#btn-example');
    await expect(page.locator('.toast').last()).toHaveText('Actualizado: 1 playlist');
    await expect(page.locator('.song-row')).toHaveCount(2);
});
