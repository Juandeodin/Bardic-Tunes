const { test, expect, playlist } = require('../ayudas/app');

test.use({ admins: ['Admin'] });

/** Abre el tutorial, lo recorre entero y devuelve los títulos y si cada paso señala algo. */
async function recorrer(page) {
    const pasos = [];
    await page.click('#btn-tutorial');
    await expect(page.locator('.tutorial-popover')).toBeVisible();
    const total = await page.locator('.tutorial-dot').count();
    for (let i = 1; i <= total; i++) {
        await expect(page.locator('.tutorial-step-count')).toHaveText(`${i} / ${total}`);
        // El foco se coloca en el fotograma siguiente
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        pasos.push({
            titulo:  await page.locator('.tutorial-title').textContent(),
            senala:  await page.locator('.tutorial-spotlight').isVisible()
        });
        await page.click('.tutorial-btn-primary');
    }
    await expect(page.locator('body')).not.toHaveClass(/tutorial-active/);
    return pasos;
}

const titulos = (pasos) => pasos.map(p => p.titulo);

test('el tutorial explica las opciones nuevas y cada paso señala su elemento', async ({ abrirApp }) => {
    const page  = await abrirApp({ campaigns: [playlist('Taberna', ['a'])] });
    await page.click('#btn-sfx');   // con el tablero abierto, vuelve a la biblioteca
    const pasos = await recorrer(page);
    expect(titulos(pasos)).toEqual(expect.arrayContaining(['Descríbela', 'Etiquetas de Colores', 'Ordena tus Efectos']));
    // Solo la bienvenida y la despedida van centradas
    expect(pasos.slice(1, -1).filter(p => !p.senala)).toEqual([]);
    // Sin ejemplo publicado no hay botón, así que tampoco paso
    expect(titulos(pasos)).not.toContain('Contenido de Ejemplo');
    expect(titulos(pasos)).not.toContain('Publica el Ejemplo');
});

test('el paso del contenido de ejemplo depende de la cuenta', async ({ page, abrirApp, servidor }) => {
    const admin = await servidor.registrar('Admin');
    await abrirApp({ cliente: admin, campaigns: [playlist('Taberna')] });
    let pasos = titulos(await recorrer(page));
    expect(pasos).toContain('Publica el Ejemplo');
    expect(pasos).not.toContain('Contenido de Ejemplo');

    expect((await admin.post('/api/example')).status).toBe(200);
    await abrirApp({ campaigns: [playlist('Posada')] });
    pasos = titulos(await recorrer(page));
    expect(pasos).toContain('Contenido de Ejemplo');
    expect(pasos).not.toContain('Publica el Ejemplo');
});
