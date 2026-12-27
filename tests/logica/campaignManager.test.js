const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { cargarClase } = require('../ayudas/navegador-falso');

let entorno, gestor, taberna, combate;
const pista     = (nombre) => ({ path: nombre + '.mp3', name: nombre, src: '/' + nombre + '.mp3', extension: '.mp3' });
const efecto    = (nombre) => ({ name: nombre, fileName: nombre + '.mp3', src: '/' + nombre + '.mp3' });
const nombres   = (lista) => lista.map(x => x.name).join('');
const guardados = () => entorno.peticiones.filter(p => p.metodo === 'PUT');

beforeEach(() => {
    const cargado = cargarClase('campaignManager.js', 'CampaignManager');
    entorno = cargado.entorno;
    gestor  = new cargado.CampaignManager();
    gestor.setToken('token');
    taberna = gestor.createCampaign('Taberna');
    combate = gestor.createCampaign('Combate');
    gestor.addTracks(taberna.id, ['a', 'b', 'c'].map(pista));
    gestor.setActiveCampaign(taberna.id);
    entorno.peticiones.length = 0;
});

// ---------- Carga y guardado ----------

test('cargar envía el token y recupera los datos', async () => {
    entorno.responder = () => ({ datos: { campaigns: [{ id: 'x', name: 'X', tracks: [] }], activeCampaignId: 'x', tutorialSeen: true, isAdmin: true } });
    await gestor.load();
    assert.equal(entorno.peticiones[0].cabeceras.Authorization, 'Bearer token');
    assert.equal(gestor.getActiveCampaign().name, 'X');
    assert.equal(gestor.isAdmin, true);
    assert.deepEqual(gestor.getSoundEffects(), []);
});

test('si la playlist activa ya no existe, activa la primera', async () => {
    entorno.responder = () => ({ datos: { campaigns: [{ id: 'x', name: 'X', tracks: [] }], activeCampaignId: 'borrada' } });
    await gestor.load();
    assert.equal(gestor.activeCampaignId, 'x');
});

test('cargar falla si la sesión no es válida', async () => {
    entorno.responder = () => ({ status: 401 });
    await assert.rejects(gestor.load(), /401/);
});

test('guardar envía todos los campos persistentes', async () => {
    await gestor.save();
    assert.deepEqual(Object.keys(guardados()[0].cuerpo).sort(),
        ['activeCampaignId', 'campaigns', 'soundEffects', 'soundFolders', 'tutorialSeen']);
});

// ---------- Playlists ----------

test('crear y renombrar limpian espacios y no dejan nombres vacíos', () => {
    assert.equal(gestor.createCampaign('  Viaje ').name, 'Viaje');
    assert.equal(gestor.createCampaign('   ').name, 'Nueva Playlist');
    gestor.renameCampaign(taberna.id, '  ');
    assert.equal(taberna.name, 'Taberna');
    gestor.renameCampaign(taberna.id, ' Posada ');
    assert.equal(taberna.name, 'Posada');
});

test('eliminar la playlist activa activa otra', () => {
    gestor.deleteCampaign(taberna.id);
    assert.equal(gestor.activeCampaignId, combate.id);
    gestor.deleteCampaign(combate.id);
    assert.equal(gestor.getActiveCampaign(), null);
});

test('reordenar acota la posición a la lista', () => {
    gestor.reorderCampaign(taberna.id, 99);
    assert.deepEqual(gestor.getCampaigns().map(c => c.name), ['Combate', 'Taberna']);
    gestor.reorderCampaign(taberna.id, -5);
    assert.deepEqual(gestor.getCampaigns().map(c => c.name), ['Taberna', 'Combate']);
});

// ---------- Canciones ----------

test('añadir canciones ignora repetidas y nunca guarda el objeto File', () => {
    const conFichero = { ...pista('d'), file: new File(['x'], 'd.mp3'), objectUrl: 'blob:x' };
    assert.equal(gestor.addTracks(taberna.id, [pista('a'), conFichero, conFichero]), 1);
    const guardada = guardados().at(-1).cuerpo.campaigns[0].tracks[3];
    assert.deepEqual(guardada, {
        path: 'd.mp3', name: 'd', displayName: 'd', folder: '', description: '', src: '/d.mp3', extension: '.mp3', tags: []
    });
    assert.ok(!('file' in taberna.tracks[3]));
});

test('reordenar, describir y quitar canciones', () => {
    gestor.reorderTrack(taberna.id, 'a.mp3', 2);
    assert.equal(nombres(taberna.tracks), 'bca');
    gestor.updateTrackDescription(taberna.id, 'c.mp3', 'Tensión');
    assert.equal(taberna.tracks[1].description, 'Tensión');
    gestor.removeTrack(taberna.id, 'c.mp3');
    assert.equal(nombres(taberna.tracks), 'ba');
});

test('renombrar una canción cambia solo el nombre visible y viaja al copiarla', () => {
    entorno.peticiones.length = 0;
    assert.equal(gestor.renameTrack(taberna.id, 'a.mp3', '  Llegada \n al pueblo '), 'Llegada al pueblo');
    assert.equal(taberna.tracks[0].displayName, 'Llegada al pueblo');
    assert.equal(taberna.tracks[0].name, 'a');
    assert.equal(guardados().length, 1);

    // Vacío o igual: se queda como estaba, sin guardar
    assert.equal(gestor.renameTrack(taberna.id, 'a.mp3', '  '), 'Llegada al pueblo');
    assert.equal(gestor.renameTrack(taberna.id, 'a.mp3', 'Llegada al pueblo'), 'Llegada al pueblo');
    assert.equal(gestor.renameTrack(taberna.id, 'no-existe.mp3', 'x'), null);
    assert.equal(guardados().length, 1);

    gestor.transferTracks(taberna.id, combate.id, ['a.mp3'], false);
    assert.equal(combate.tracks[0].displayName, 'Llegada al pueblo');
});

test('copiar a otra playlist conserva la descripción pero no los tags', () => {
    const tag = gestor.createTag(taberna.id, 'Calma');
    gestor.addTagToTrack(taberna.id, 'a.mp3', tag.id);
    gestor.updateTrackDescription(taberna.id, 'a.mp3', 'Entrada');
    assert.equal(gestor.transferTracks(taberna.id, combate.id, ['a.mp3', 'no-existe.mp3'], false), 1);
    assert.equal(combate.tracks[0].description, 'Entrada');
    assert.deepEqual(combate.tracks[0].tags, []);
    assert.equal(nombres(taberna.tracks), 'abc');
});

test('mover quita del origen incluso lo que ya estaba en el destino, con un solo guardado', () => {
    gestor.addTracks(combate.id, [pista('a')]);
    entorno.peticiones.length = 0;
    assert.equal(gestor.transferTracks(taberna.id, combate.id, ['a.mp3', 'b.mp3'], true), 1);
    assert.equal(nombres(taberna.tracks), 'c');
    assert.equal(nombres(combate.tracks), 'ab');
    assert.equal(guardados().length, 1);
});

// ---------- Tags ----------

test('no se repiten tags en una playlist, aunque cambien las mayúsculas', () => {
    assert.ok(gestor.createTag(taberna.id, ' Calma '));
    assert.equal(gestor.createTag(taberna.id, 'CALMA'), null);
    assert.equal(gestor.createTag(taberna.id, '  '), null);
    assert.ok(gestor.createTag(combate.id, 'Calma'));
});

test('poner, quitar y eliminar tags', () => {
    const { id } = gestor.createTag(taberna.id, 'Calma');
    gestor.toggleTagOnTrack(taberna.id, 'a.mp3', id);
    gestor.addTagToTrack(taberna.id, 'a.mp3', id);
    assert.deepEqual(taberna.tracks[0].tags, [id]);
    gestor.toggleTagOnTrack(taberna.id, 'a.mp3', id);
    assert.deepEqual(taberna.tracks[0].tags, []);

    gestor.addTagToTrack(taberna.id, 'b.mp3', id);
    gestor.deleteTag(taberna.id, id);
    assert.deepEqual(taberna.tags, []);
    assert.deepEqual(taberna.tracks[1].tags, []);
});

test('editar un tag cambia nombre y color, y rechaza datos no válidos o repetidos', () => {
    const { id } = gestor.createTag(taberna.id, 'Calma');
    gestor.createTag(taberna.id, 'Tensión');
    gestor.addTagToTrack(taberna.id, 'a.mp3', id);
    entorno.peticiones.length = 0;

    assert.ok(gestor.updateTag(taberna.id, id, { name: ' CALMA ', color: '#ffcc00' }));
    assert.deepEqual({ ...taberna.tags[0] }, { id, name: 'CALMA', color: '#ffcc00' });
    assert.deepEqual(taberna.tracks[0].tags, [id]);

    assert.equal(gestor.updateTag(taberna.id, id, { name: 'tensión', color: '#ffcc00' }), null);
    assert.equal(gestor.updateTag(taberna.id, id, { name: ' ', color: '#ffcc00' }), null);
    assert.equal(gestor.updateTag(taberna.id, id, { name: 'Calma', color: 'red' }), null);
    assert.equal(gestor.updateTag(taberna.id, 'no-existe', { name: 'X', color: '#ffcc00' }), null);
    assert.ok(gestor.updateTag(taberna.id, id, { name: 'CALMA', color: '#ffcc00' }));   // sin cambios
    assert.equal(taberna.tags[0].name, 'CALMA');
    assert.equal(guardados().length, 1);
});

test('reordenar tags: uno ocupa el sitio de otro', () => {
    const [a, b, c] = ['a', 'b', 'c'].map(n => gestor.createTag(taberna.id, n).id);
    entorno.peticiones.length = 0;
    gestor.reorderTag(taberna.id, a, c);
    assert.equal(nombres(taberna.tags), 'bca');
    gestor.reorderTag(taberna.id, a, b);
    assert.equal(nombres(taberna.tags), 'abc');
    gestor.reorderTag(taberna.id, a, a);
    gestor.reorderTag(taberna.id, a, 'no-existe');
    assert.equal(nombres(taberna.tags), 'abc');
    assert.equal(guardados().length, 2);
});

// ---------- Efectos y carpetas ----------

test('los efectos nuevos entran en la carpeta indicada, o sin carpeta si ya no existe', () => {
    const clima = gestor.createSoundFolder('Clima');
    gestor.addSoundEffects([efecto('a')], clima.id);
    gestor.addSoundEffects([efecto('b')], 'borrada');
    assert.deepEqual(gestor.getSoundEffects().map(s => s.folderId), [clima.id, null]);
    assert.equal(gestor.getSoundEffects()[0].volume, 1);
});

test('editar un efecto guarda solo si algo cambia', () => {
    gestor.addSoundEffects([efecto('a')]);
    const { id } = gestor.getSoundEffects()[0];
    entorno.peticiones.length = 0;
    gestor.updateSoundEffect(id, { name: 'a', volume: 1 });
    assert.equal(guardados().length, 0);
    gestor.updateSoundEffect(id, { volume: 0.3 });
    assert.equal(gestor.getSoundEffectById(id).volume, 0.3);
    assert.equal(guardados().length, 1);
});

test('reordenar y borrar varios efectos a la vez', () => {
    gestor.addSoundEffects(['a', 'b', 'c', 'd'].map(efecto));
    const [a, b, c, d] = gestor.getSoundEffects().map(s => s.id);
    gestor.reorderSoundEffects([a, c], d, true);
    assert.equal(nombres(gestor.getSoundEffects()), 'bdac');
    gestor.reorderSoundEffects([c], b, false);
    assert.equal(nombres(gestor.getSoundEffects()), 'cbda');
    gestor.removeSoundEffects([a, b]);
    assert.equal(nombres(gestor.getSoundEffects()), 'cd');
});

test('el nombre de una carpeta es único solo entre hermanas', () => {
    const clima = gestor.createSoundFolder('Clima');
    assert.equal(gestor.createSoundFolder('clima'), null);
    assert.ok(gestor.createSoundFolder('Clima', clima.id));
    const otra = gestor.createSoundFolder('Otra');
    assert.equal(gestor.renameSoundFolder(otra.id, 'CLIMA'), false);
    assert.equal(gestor.renameSoundFolder(clima.id, 'CLIMA'), true);
});

test('subir una carpeta reproduce su ruta y reutiliza la que ya exista', () => {
    gestor.addSoundEffectsToPath([efecto('a')], ['Sonidos', 'Clima']);
    gestor.addSoundEffectsToPath([efecto('b')], ['sonidos', 'Clima', 'Lluvia']);
    assert.equal(gestor.soundFolders.length, 3);
    const ruta = gestor.getSoundFolderPath(gestor.getSoundEffects()[1].folderId);
    assert.deepEqual(ruta.map(f => f.name), ['Sonidos', 'Clima', 'Lluvia']);
});

test('eliminar una carpeta quita sus subcarpetas y conserva los efectos en la superior', () => {
    gestor.addSoundEffectsToPath([efecto('a')], ['Sonidos', 'Clima', 'Lluvia']);
    const [sonidos, clima] = gestor.soundFolders;
    gestor.removeSoundFolder(clima.id);
    assert.deepEqual(gestor.soundFolders, [sonidos]);
    assert.equal(gestor.getSoundEffects()[0].folderId, sonidos.id);
});

// ---------- Contenido de ejemplo ----------

test('añadir el ejemplo crea copias propias y repetirlo no duplica', () => {
    const ejemplo = {
        campaigns:    [{ id: 'e1', name: 'Bosque', tracks: [pista('z')], tags: [] }],
        soundEffects: [{ ...efecto('lluvia'), id: 's1', folderId: 'hija' }],
        soundFolders: [{ id: 'madre', name: 'Clima', parentId: null }, { id: 'hija', name: 'Agua', parentId: 'madre' }]
    };
    const clima = gestor.createSoundFolder('Clima');
    assert.deepEqual(gestor.addExample(ejemplo), { campaigns: 1, updated: 0, soundEffects: 1 });

    const copia = gestor.getCampaigns().at(-1);
    assert.equal(copia.exampleId, 'e1');
    assert.notEqual(copia.id, 'e1');
    const ruta = gestor.getSoundFolderPath(gestor.getSoundEffects()[0].folderId);
    assert.deepEqual(ruta.map(f => f.name), ['Clima', 'Agua']);
    assert.equal(ruta[0].id, clima.id);

    gestor.renameCampaign(copia.id, 'Mi bosque');
    assert.deepEqual(gestor.addExample(ejemplo), { campaigns: 0, updated: 0, soundEffects: 0 });
    assert.equal(copia.name, 'Mi bosque');
});

const ejemploCon = (canciones, tags = []) => ({
    campaigns: [{ id: 'e1', name: 'Bosque', tracks: canciones, tags }], soundEffects: [], soundFolders: []
});

test('repetir el ejemplo trae los cambios de canciones del admin y respeta los del usuario', () => {
    gestor.addExample(ejemploCon(['a', 'b', 'c'].map(pista)));
    const copia = gestor.getCampaigns().at(-1);
    gestor.addTracks(copia.id, [pista('propia')]);
    gestor.removeTrack(copia.id, 'a.mp3');
    gestor.updateTrackDescription(copia.id, 'b.mp3', 'Mi nota');
    entorno.peticiones.length = 0;

    // El admin quita "c" y añade "d"; "a" sigue publicada, pero el usuario la había quitado
    const nuevo = ejemploCon(['a', 'b', 'd'].map(pista));
    assert.deepEqual(gestor.addExample(nuevo), { campaigns: 0, updated: 1, soundEffects: 0 });
    assert.deepEqual(copia.tracks.map(t => t.name), ['b', 'propia', 'd']);
    assert.equal(copia.tracks[0].description, 'Mi nota');
    assert.equal(guardados().length, 1);

    assert.deepEqual(gestor.addExample(nuevo), { campaigns: 0, updated: 0, soundEffects: 0 });
    assert.equal(guardados().length, 1);
});

test('las canciones nuevas del ejemplo llegan con sus tags, sin repetir los que ya haya', () => {
    gestor.addExample(ejemploCon([pista('a')]));
    const copia = gestor.getCampaigns().at(-1);
    const calma = gestor.createTag(copia.id, 'calma');
    gestor.addExample(ejemploCon([pista('a'), { ...pista('b'), tags: ['t1', 't2'] }], [
        { id: 't1', name: 'Calma', color: '#111111' }, { id: 't2', name: 'Noche', color: '#222222' }
    ]));
    assert.deepEqual(copia.tags.map(t => t.name), ['calma', 'Noche']);
    assert.deepEqual(copia.tracks[1].tags, [calma.id, 't2']);
});

test('las copias antiguas, sin registro de lo publicado, también se actualizan', () => {
    const publicada = (n) => ({ ...pista(n), src: '/example-music/' + n + '.mp3' });
    gestor.addExample(ejemploCon([publicada('a'), publicada('vieja')]));
    const copia = gestor.getCampaigns().at(-1);
    delete copia.examplePaths;
    gestor.addTracks(copia.id, [pista('propia'), publicada('de-otra')]);

    const nuevo = ejemploCon([publicada('a'), publicada('nueva')]);
    nuevo.campaigns.push({ id: 'e2', name: 'Otra', tracks: [publicada('de-otra')], tags: [] });
    assert.equal(gestor.addExample(nuevo).updated, 1);
    assert.deepEqual(copia.tracks.map(t => t.name), ['a', 'propia', 'de-otra', 'nueva']);
});

test('la descripción de una playlist se recorta y solo se guarda si cambia', () => {
    gestor.updateCampaignDescription(taberna.id, '  Noches de posada ');
    gestor.updateCampaignDescription(taberna.id, 'Noches de posada');
    gestor.updateCampaignDescription('no-existe', 'x');
    assert.equal(taberna.description, 'Noches de posada');
    assert.equal(guardados().length, 1);
});
