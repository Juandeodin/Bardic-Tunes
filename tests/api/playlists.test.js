const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { arrancarServidor } = require('../ayudas/servidor');

let servidor;
before(async () => { servidor = await arrancarServidor({ admins: ['Admin'] }); });
after(() => servidor.parar());

const DATOS = {
    activeCampaignId: 'c1',
    tutorialSeen: true,
    campaigns: [{
        id: 'c1', name: 'Taberna', createdAt: 1,
        tracks: [{ path: 'a.mp3', name: 'a', displayName: 'a', folder: '', description: 'Entrada', src: '/a.mp3', extension: '.mp3', tags: ['t1'] }],
        tags: [{ id: 't1', name: 'Calma', color: '#fff' }]
    }],
    soundEffects: [{ id: 's1', name: 'Trueno', icon: '⚡', src: '/t.mp3', fileName: 't.mp3', volume: 0.5, loop: true, folderId: 'f1' }],
    soundFolders: [{ id: 'f1', name: 'Clima', parentId: null }]
};

test('una cuenta nueva empieza vacía', async () => {
    const usuario = await servidor.registrar('Nueva');
    assert.deepEqual((await usuario.get('/api/campaigns')).datos,
        { campaigns: [], activeCampaignId: null, isAdmin: false, hasExample: false });
});

test('se recupera todo lo que se guarda', async () => {
    const usuario = await servidor.registrar('Completa');
    assert.equal((await usuario.put('/api/campaigns', DATOS)).status, 200);
    assert.deepEqual((await usuario.get('/api/campaigns')).datos, { ...DATOS, isAdmin: false, hasExample: false });
});

test('cada usuario solo ve lo suyo', async () => {
    const ana  = await servidor.registrar('Ana');
    const berto = await servidor.registrar('Berto');
    await ana.put('/api/campaigns', DATOS);
    assert.deepEqual((await berto.get('/api/campaigns')).datos.campaigns, []);
});

test('un cliente antiguo que no envía los efectos no los borra', async () => {
    const usuario = await servidor.registrar('Antiguo');
    await usuario.put('/api/campaigns', DATOS);
    await usuario.put('/api/campaigns', { campaigns: [], activeCampaignId: null });
    const { datos } = await usuario.get('/api/campaigns');
    assert.deepEqual(datos.campaigns, []);
    assert.deepEqual(datos.soundEffects, DATOS.soundEffects);
    assert.deepEqual(datos.soundFolders, DATOS.soundFolders);
});

test('rechaza datos sin lista de playlists y conserva lo guardado', async () => {
    const usuario = await servidor.registrar('Rota');
    await usuario.put('/api/campaigns', DATOS);
    assert.equal((await usuario.put('/api/campaigns', { campaigns: 'no' })).status, 400);
    assert.deepEqual((await usuario.get('/api/campaigns')).datos.campaigns, DATOS.campaigns);
});

test('isAdmin sale de ADMIN_USERS, no de lo que envíe el cliente', async () => {
    const admin   = await servidor.registrar('admin');
    const usuario = await servidor.registrar('Tramposo');
    await usuario.put('/api/campaigns', { ...DATOS, isAdmin: true });
    assert.equal((await admin.get('/api/campaigns')).datos.isAdmin, true);
    assert.equal((await usuario.get('/api/campaigns')).datos.isAdmin, false);
});
