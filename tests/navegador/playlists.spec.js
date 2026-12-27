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

    // El path viaja en un atributo: si se corta en las comillas, la selección no encuentra la canción
    await page.locator('.song-row .col-num').click();
    await page.click('#btn-sel-queue');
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

test('el nombre de una canción se edita en la tabla y se guarda', async ({ page, abrirApp, usuario }) => {
    const guardado = async () => (await usuario.get('/api/campaigns')).datos.campaigns[0].tracks[0].displayName;
    const renombrar = async () => {
        await fila(page, 'a').hover();
        await fila(page, 'a').locator('.btn-rename-track').click();
    };
    await abrirApp({ campaigns: [playlist('Taberna', ['a', 'b'])] });
    await fila(page, 'a').locator('.col-num').click();
    await page.click('#btn-sel-queue');

    await renombrar();
    await page.keyboard.type('Noche en <b>la posada</b>');
    await page.keyboard.press('Enter');
    await expect(nombres(page)).toHaveText(['Noche en <b>la posada</b>', 'b']);
    await expect(page.locator('.chip-name')).toHaveText('Noche en <b>la posada</b>');
    await expect.poll(guardado).toBe('Noche en <b>la posada</b>');

    // Escape descarta, y vacío deja el que tenía
    await renombrar();
    await page.keyboard.type('descartado');
    await page.keyboard.press('Escape');
    await renombrar();
    await page.keyboard.press('Delete');
    await page.keyboard.press('Enter');
    await expect(nombres(page).first()).toHaveText('Noche en <b>la posada</b>');

    await page.reload();
    await expect(nombres(page)).toHaveText(['Noche en <b>la posada</b>', 'b']);
    await page.fill('#search-input', 'posada');
    await expect(nombres(page)).toHaveCount(1);
});

test('el clic derecho en una canción muestra sus acciones', async ({ page, abrirApp, usuario }) => {
    const menu     = page.locator('#track-menu');
    const accion   = (nombre) => menu.getByRole('menuitem', { name: nombre });
    const abrir    = (nombre) => fila(page, nombre).locator('.col-num').click({ button: 'right' });
    const guardada = async () => (await usuario.get('/api/campaigns')).datos.campaigns[0].tracks[0];
    await abrirApp({ campaigns: [playlist('Taberna', ['a', 'b', 'c'])] });

    // Selecciona la canción pulsada, y se cierra con Escape o con un clic fuera
    await abrir('a');
    await expect(page.locator('.song-row.selected')).toHaveCount(1);
    await expect(menu.getByRole('menuitem')).toHaveCount(6);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await abrir('a');
    await page.click('#campaign-title');
    await expect(menu).toHaveCount(0);

    await abrir('a');
    await accion('Renombrar').click();
    await page.keyboard.type('Posada');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await guardada()).displayName).toBe('Posada');

    await abrir('a');
    await accion('Editar descripción').click();
    await page.keyboard.type('Llegada');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await guardada()).description).toBe('Llegada');

    // Sobre una selección múltiple actúa en todas, sin las acciones de una sola canción
    await fila(page, 'b').locator('.col-num').click();
    await fila(page, 'c').locator('.col-num').click({ modifiers: ['Control'] });
    await abrir('c');
    await expect(menu.getByRole('menuitem')).toHaveCount(3);
    await accion('Añadir a la cola').click();
    await expect(page.locator('.chip-name')).toHaveText(['b', 'c']);

    await abrir('c');
    await accion('Etiquetas').click();
    await page.locator('.tag-picker-input').fill('Calma');
    await page.keyboard.press('Enter');
    await expect(page.locator('.tag-pill')).toHaveText(['Calma', 'Calma']);

    page.on('dialog', d => d.accept());
    await abrir('c');
    await accion('Eliminar').click();
    await expect(nombres(page)).toHaveText(['Posada']);
});

test('cada playlist tiene su descripción junto al nombre', async ({ page, abrirApp, usuario }) => {
    const desc      = page.locator('#campaign-description');
    const guardadas = async () => (await usuario.get('/api/campaigns')).datos.campaigns.map(c => c.description || '');
    await abrirApp({ campaigns: [playlist('Taberna', ['a']), playlist('Combate')] });
    await expect(desc).toHaveValue('');

    // Se guarda al pulsar fuera, también si es en otra playlist
    await desc.fill('Noches de "posada" <b>');
    await page.locator('.campaign-item', { hasText: 'Combate' }).click();
    await expect(desc).toHaveValue('');
    await expect.poll(guardadas).toEqual(['Noches de "posada" <b>', '']);

    await desc.fill('Emboscadas');
    await desc.press('Enter');
    await expect.poll(guardadas).toEqual(['Noches de "posada" <b>', 'Emboscadas']);

    await desc.fill('descartado');
    await desc.press('Escape');
    await expect(desc).toHaveValue('Emboscadas');

    await page.reload();
    await expect(desc).toHaveValue('Emboscadas');
    const titulo = await page.locator('#campaign-title').boundingBox();
    const caja   = await desc.boundingBox();
    expect(caja.x).toBeGreaterThanOrEqual(titulo.x + titulo.width);
    expect(Math.abs((caja.y + caja.height / 2) - (titulo.y + titulo.height / 2))).toBeLessThan(5);
});

test('sin playlist activa no hay descripción', async ({ page, abrirApp }) => {
    await abrirApp();
    await expect(page.locator('#campaign-description')).toBeHidden();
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

test('las etiquetas tienen su columna, que también sirve para seleccionar la fila', async ({ page, abrirApp }) => {
    const p = playlist('Taberna', ['a', 'b']);
    p.tags = [{ id: 't1', name: 'Calma', color: '#4a7c59' }];
    p.tracks[0].tags = ['t1'];
    await abrirApp({ campaigns: [p] });
    await expect(page.locator('.song-table-header th')).toHaveText(['#', 'Canción', 'Descripción', 'Etiquetas']);
    await expect(page.locator('.song-actions')).toHaveCount(0);
    await expect(fila(page, 'a').locator('.col-tags .tag-pill')).toHaveText('Calma');

    // Zona vacía, a la derecha de las etiquetas
    const celda = fila(page, 'b').locator('.col-tags');
    const { width, height } = await celda.boundingBox();
    await celda.click({ position: { x: width - 25, y: height / 2 } });
    await expect(fila(page, 'b')).toHaveClass(/selected/);

    // El botón de etiquetas abre el selector sin cambiar la selección
    await fila(page, 'a').locator('.btn-add-tag').click();
    await expect(page.locator('.tag-picker')).toBeVisible();
    await expect(fila(page, 'a')).not.toHaveClass(/selected/);
});

test('editar una etiqueta: nombre, color, repetidas y cancelar', async ({ page, abrirApp, usuario }) => {
    const p = playlist('Taberna', ['a']);
    p.tags = [{ id: 't1', name: 'Calma', color: '#4a7c59' }, { id: 't2', name: 'Tensión', color: '#9b4444' }];
    p.tracks[0].tags = ['t1'];
    await abrirApp({ campaigns: [p] });
    const editar = page.locator('.tag-edit').first();
    const editor = page.locator('.tag-editor');
    const nombre = editor.locator('.tag-picker-input');
    const pildora = fila(page, 'a').locator('.tag-pill');

    // De la paleta, y sin activar el filtro de la etiqueta
    await editar.click();
    await expect(nombre).toHaveValue('Calma');
    await expect(page.locator('.tag-chip.active')).toHaveCount(0);
    await nombre.fill('Bosque');
    await editor.locator('[data-color="#4a6fa5"]').click();
    await editor.locator('.tag-editor-save').click();
    await expect(editor).toHaveCount(0);
    await expect(pildora).toHaveText('Bosque');
    await expect(pildora).toHaveCSS('background-color', 'rgb(74, 111, 165)');

    // Color libre y claro: el texto pasa a ser oscuro
    await editar.click();
    const cuadro = await editor.boundingBox();
    const libre  = await editor.locator('.tag-color-custom').boundingBox();
    expect(libre.x + libre.width).toBeLessThan(cuadro.x + cuadro.width);
    await editor.locator('.tag-color-custom').fill('#ffee88');
    await nombre.press('Enter');
    await expect(pildora).toHaveCSS('background-color', 'rgb(255, 238, 136)');
    await expect(pildora).toHaveCSS('color', 'rgb(30, 26, 20)');

    // Un nombre repetido no se guarda; Escape y el clic fuera descartan
    await editar.click();
    await nombre.fill('tensión');
    await nombre.press('Enter');
    await expect(editor).toBeVisible();
    await nombre.press('Escape');
    await expect(editor).toHaveCount(0);
    await editar.click();
    await nombre.fill('Otra');
    await page.locator('#campaign-title').click();
    await expect(editor).toHaveCount(0);
    await expect(pildora).toHaveText('Bosque');

    await expect.poll(async () => (await usuario.get('/api/campaigns')).datos.campaigns[0].tags[0])
        .toEqual({ id: 't1', name: 'Bosque', color: '#ffee88' });
});

test('arrastrar una etiqueta sobre otra cambia el orden, también en las canciones', async ({ page, abrirApp, usuario }) => {
    const p = playlist('Taberna', ['a']);
    p.tags = ['Uno', 'Dos', 'Tres'].map(n => ({ id: n, name: n, color: '#4a7c59' }));
    p.tracks[0].tags = ['Uno', 'Tres'];
    await abrirApp({ campaigns: [p] });
    const chip     = (nombre) => page.locator('.tag-chip', { hasText: nombre });
    const pildoras = fila(page, 'a').locator('.tag-pill');

    await chip('Uno').dragTo(chip('Tres'));
    await expect(page.locator('.tag-chip')).toHaveText([/Dos/, /Tres/, /Uno/]);
    await expect(pildoras).toHaveText(['Tres', 'Uno']);
    await chip('Uno').dragTo(chip('Tres'));
    await expect(page.locator('.tag-chip')).toHaveText([/Dos/, /Uno/, /Tres/]);
    await expect(page.locator('.tag-chip.active')).toHaveCount(0);

    await expect.poll(async () => (await usuario.get('/api/campaigns')).datos.campaigns[0].tags.map(t => t.id))
        .toEqual(['Dos', 'Uno', 'Tres']);
});

test('un nombre muy largo se recorta y no saca las etiquetas de la vista', async ({ page, abrirApp }) => {
    await page.setViewportSize({ width: 700, height: 600 });
    await abrirApp({ campaigns: [playlist('Taberna', ['Un nombre larguísimo '.repeat(8).trim()])] });
    const { x, width } = await page.locator('td.col-tags').boundingBox();
    expect(x + width).toBeLessThanOrEqual(700);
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
