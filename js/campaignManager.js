/**
 * CampaignManager - Gestión de playlists
 * Maneja múltiples playlists, cada una con su propia biblioteca de canciones y descripciones
 */
class CampaignManager {
    constructor() {
        this.campaigns        = [];
        this.activeCampaignId = null;
        this.tutorialSeen     = false;  // ¿este usuario ya completó el tutorial?
        this.soundEffects     = [];     // soundboard del usuario, común a todas las playlists
        this.soundFolders     = [];     // carpetas del soundboard: [{ id, name, parentId }]
        this.isAdmin          = false;  // ¿puede publicar el contenido de ejemplo?
        this.hasExample       = false;  // ¿hay contenido de ejemplo publicado?
        this.token            = null;
        // load() se llama explícitamente desde app.js tras el login
    }

    setToken(token) {
        this.token = token;
    }

    // ============================================
    // PERSISTENCIA
    // ============================================

    async load() {
        try {
            const res = await fetch('/api/campaigns', {
                headers: { 'Authorization': 'Bearer ' + this.token }
            });
            if (!res.ok) throw new Error('No autenticado (' + res.status + ')');
            const data = await res.json();
            this.campaigns        = data.campaigns || [];
            this.activeCampaignId = data.activeCampaignId || null;
            this.tutorialSeen     = !!data.tutorialSeen;
            this.soundEffects     = Array.isArray(data.soundEffects) ? data.soundEffects : [];
            this.soundFolders     = Array.isArray(data.soundFolders) ? data.soundFolders : [];
            this.isAdmin          = !!data.isAdmin;
            this.hasExample       = !!data.hasExample;
            // Validar que la playlist activa existe
            if (this.activeCampaignId && !this.getCampaignById(this.activeCampaignId)) {
                this.activeCampaignId = this.campaigns.length > 0 ? this.campaigns[0].id : null;
            }
        } catch (e) {
            console.error('Error cargando playlists:', e);
            throw e; // relanzar para que app.js detecte fallos de auth
        }
    }

    save() {
        // Fire-and-forget: guarda en segundo plano sin bloquear la UI.
        // Devuelve la promesa por si hace falta esperar (p. ej. antes de publicar).
        return fetch('/api/campaigns', {
            method:  'PUT',
            headers: {
                'Content-Type':  'application/json',
                'Authorization': 'Bearer ' + this.token
            },
            body: JSON.stringify({
                campaigns:        this.campaigns,
                activeCampaignId: this.activeCampaignId,
                tutorialSeen:     this.tutorialSeen,
                soundEffects:     this.soundEffects,
                soundFolders:     this.soundFolders
            })
        }).catch(e => console.error('Error guardando playlists:', e));
    }

    /** Marca el tutorial como completado para este usuario y lo persiste */
    markTutorialSeen() {
        if (this.tutorialSeen) return;
        this.tutorialSeen = true;
        this.save();
    }

    // ============================================
    // CRUD DE PLAYLISTS
    // ============================================

    createCampaign(name) {
        const campaign = {
            id: this._generateId(),
            name: name.trim() || 'Nueva Playlist',
            description: '',
            createdAt: Date.now(),
            tracks: [],
            tags: []
        };
        this.campaigns.push(campaign);
        this.save();
        return campaign;
    }

    renameCampaign(id, name) {
        const campaign = this.getCampaignById(id);
        if (!campaign) return;
        const trimmed = name.trim();
        if (trimmed) {
            campaign.name = trimmed;
            this.save();
        }
    }

    /** Cambia la descripción de una playlist; vacía, la quita. Solo guarda si cambió */
    updateCampaignDescription(id, description) {
        const campaign = this.getCampaignById(id);
        if (!campaign) return;
        const trimmed = description.trim();
        if (trimmed === (campaign.description || '')) return;
        campaign.description = trimmed;
        this.save();
    }

    deleteCampaign(id) {
        const index = this.campaigns.findIndex(c => c.id === id);
        if (index === -1) return;
        this.campaigns.splice(index, 1);
        if (this.activeCampaignId === id) {
            this.activeCampaignId = this.campaigns.length > 0 ? this.campaigns[0].id : null;
        }
        this.save();
    }

    /**
     * Reordena una playlist moviéndola a una nueva posición en la lista.
     * @param {string} id      - id de la playlist a mover
     * @param {number} toIndex - posición destino (0-based) en el array
     */
    reorderCampaign(id, toIndex) {
        const fromIndex = this.campaigns.findIndex(c => c.id === id);
        if (fromIndex === -1) return;
        // Acotar el índice destino al rango válido
        toIndex = Math.max(0, Math.min(toIndex, this.campaigns.length - 1));
        if (fromIndex === toIndex) return;
        const [campaign] = this.campaigns.splice(fromIndex, 1);
        this.campaigns.splice(toIndex, 0, campaign);
        this.save();
    }

    setActiveCampaign(id) {
        if (!this.getCampaignById(id)) return;
        this.activeCampaignId = id;
        this.save();
    }

    getActiveCampaign() {
        if (!this.activeCampaignId) return null;
        return this.getCampaignById(this.activeCampaignId);
    }

    getCampaignById(id) {
        return this.campaigns.find(c => c.id === id) || null;
    }

    getCampaigns() {
        return this.campaigns;
    }

    // ============================================
    // GESTIÓN DE TRACKS
    // ============================================

    /**
     * Añade tracks a una playlist.
     * Solo guarda los metadatos serializables (NO el objeto File del navegador).
     * @param {string} campaignId
     * @param {Array} tracks - Array de objetos track del FileExplorer
     */
    addTracks(campaignId, tracks) {
        const campaign = this.getCampaignById(campaignId);
        if (!campaign) return;

        let added = 0;
        for (const track of tracks) {
            if (!this.hasTrack(campaignId, track.path)) {
                campaign.tracks.push({
                    path: track.path,
                    name: track.name,
                    displayName: track.displayName || track.name,
                    folder: track.folder || '',
                    description: '',
                    src: track.src || null,         // URL para tracks del servidor
                    extension: track.extension || '',
                    tags: []
                    // Nota: el objeto File NO se serializa (solo vive en FileExplorer)
                });
                added++;
            }
        }

        if (added > 0) this.save();
        return added;
    }

    /**
     * Reordena una canción dentro de una playlist moviéndola a una nueva posición.
     * @param {string} campaignId
     * @param {string} path    - path de la canción a mover
     * @param {number} toIndex - posición destino (0-based) en el array de tracks
     */
    reorderTrack(campaignId, path, toIndex) {
        const campaign = this.getCampaignById(campaignId);
        if (!campaign) return;
        const fromIndex = campaign.tracks.findIndex(t => t.path === path);
        if (fromIndex === -1) return;
        toIndex = Math.max(0, Math.min(toIndex, campaign.tracks.length - 1));
        if (fromIndex === toIndex) return;
        const [track] = campaign.tracks.splice(fromIndex, 1);
        campaign.tracks.splice(toIndex, 0, track);
        this.save();
    }

    /**
     * Copia (o mueve) canciones de una playlist a otra.
     * Conserva la descripción, pero NO los tags: los ids de tag son propios de cada playlist.
     * @param {string} fromCampaignId - playlist de origen
     * @param {string} toCampaignId   - playlist de destino
     * @param {Array}  paths          - paths de las canciones a pasar
     * @param {boolean} move          - si true, se quitan de la playlist de origen
     * @returns {number} canciones realmente añadidas al destino (las repetidas no cuentan)
     */
    transferTracks(fromCampaignId, toCampaignId, paths, move) {
        if (fromCampaignId === toCampaignId) return 0;
        const from = this.getCampaignById(fromCampaignId);
        const to   = this.getCampaignById(toCampaignId);
        if (!from || !to || !paths || paths.length === 0) return 0;

        let added   = 0;
        let changed = false;
        for (const path of paths) {
            const track = from.tracks.find(t => t.path === path);
            if (!track) continue;

            // Si ya está en el destino no se duplica, pero con `move` igualmente sale del origen
            if (!to.tracks.some(t => t.path === path)) {
                to.tracks.push({
                    path:        track.path,
                    name:        track.name,
                    displayName: track.displayName || track.name,
                    folder:      track.folder || '',
                    description: track.description || '',
                    src:         track.src || null,
                    extension:   track.extension || '',
                    tags:        []   // los tags son de cada playlist: no viajan
                });
                added++;
                changed = true;
            }

            if (move) {
                const idx = from.tracks.findIndex(t => t.path === path);
                if (idx !== -1) { from.tracks.splice(idx, 1); changed = true; }
            }
        }

        // Un solo guardado al final: save() manda el blob entero de playlists
        if (changed) this.save();
        return added;
    }

    removeTrack(campaignId, path) {
        const campaign = this.getCampaignById(campaignId);
        if (!campaign) return;
        const index = campaign.tracks.findIndex(t => t.path === path);
        if (index !== -1) {
            campaign.tracks.splice(index, 1);
            this.save();
        }
    }

    /**
     * Cambia el nombre visible de una canción; `name` (el del fichero) no se toca.
     * Un nombre vacío se ignora. Solo guarda si cambió.
     * @returns {string|null} nombre con el que queda, o null si la canción no existe
     */
    renameTrack(campaignId, path, displayName) {
        const track = this.getCampaignById(campaignId)?.tracks.find(t => t.path === path);
        if (!track) return null;
        const current = track.displayName || track.name;
        const trimmed = displayName.replace(/\s+/g, ' ').trim();
        if (!trimmed || trimmed === current) return current;
        track.displayName = trimmed;
        this.save();
        return trimmed;
    }

    updateTrackDescription(campaignId, path, description) {
        const campaign = this.getCampaignById(campaignId);
        if (!campaign) return;
        const track = campaign.tracks.find(t => t.path === path);
        if (track) {
            track.description = description;
            this.save();
        }
    }

    hasTrack(campaignId, path) {
        const campaign = this.getCampaignById(campaignId);
        if (!campaign) return false;
        return campaign.tracks.some(t => t.path === path);
    }

    // ============================================
    // TAGS
    // ============================================

    /** Paleta de colores de los tags: se asignan en este orden al crearlos */
    static get TAG_COLORS() {
        return ['#9b4444','#4a6fa5','#4a7c59','#7b5c9a','#8b6914','#3a7a8a','#8a5a3a','#3a4a8a'];
    }

    _nextTagColor(campaign) {
        const COLORS = CampaignManager.TAG_COLORS;
        return COLORS[(campaign.tags || []).length % COLORS.length];
    }

    createTag(campaignId, name) {
        const campaign = this.getCampaignById(campaignId);
        if (!campaign) return null;
        if (!campaign.tags) campaign.tags = [];
        const trimmed = name.trim();
        if (!trimmed) return null;
        if (campaign.tags.some(t => t.name.toLowerCase() === trimmed.toLowerCase())) return null;
        const tag = { id: this._generateId(), name: trimmed, color: this._nextTagColor(campaign) };
        campaign.tags.push(tag);
        this.save();
        return tag;
    }

    /**
     * Cambia el nombre y el color (#rrggbb) de un tag.
     * Devuelve null, sin cambiar nada, si un dato no es válido o el nombre ya lo usa otro tag.
     */
    updateTag(campaignId, tagId, { name, color }) {
        const tags = this.getCampaignById(campaignId)?.tags || [];
        const tag  = tags.find(t => t.id === tagId);
        const trimmed = name.trim();
        if (!tag || !trimmed || !/^#[0-9a-f]{6}$/i.test(color)) return null;
        if (tags.some(t => t !== tag && t.name.toLowerCase() === trimmed.toLowerCase())) return null;
        if (tag.name !== trimmed || tag.color !== color) {
            tag.name  = trimmed;
            tag.color = color;
            this.save();
        }
        return tag;
    }

    /** Mueve un tag al sitio que ocupa otro; los demás se desplazan */
    reorderTag(campaignId, tagId, targetId) {
        const tags = this.getCampaignById(campaignId)?.tags || [];
        const from = tags.findIndex(t => t.id === tagId);
        const to   = tags.findIndex(t => t.id === targetId);
        if (from === -1 || to === -1 || from === to) return;
        tags.splice(to, 0, ...tags.splice(from, 1));
        this.save();
    }

    deleteTag(campaignId, tagId) {
        const campaign = this.getCampaignById(campaignId);
        if (!campaign) return;
        campaign.tags = (campaign.tags || []).filter(t => t.id !== tagId);
        campaign.tracks.forEach(track => {
            if (track.tags) track.tags = track.tags.filter(id => id !== tagId);
        });
        this.save();
    }

    toggleTagOnTrack(campaignId, trackPath, tagId) {
        const campaign = this.getCampaignById(campaignId);
        if (!campaign) return;
        const track = campaign.tracks.find(t => t.path === trackPath);
        if (!track) return;
        if (!track.tags) track.tags = [];
        const idx = track.tags.indexOf(tagId);
        if (idx !== -1) track.tags.splice(idx, 1);
        else track.tags.push(tagId);
        this.save();
    }

    addTagToTrack(campaignId, trackPath, tagId) {
        const campaign = this.getCampaignById(campaignId);
        if (!campaign) return;
        const track = campaign.tracks.find(t => t.path === trackPath);
        if (!track) return;
        if (!track.tags) track.tags = [];
        if (!track.tags.includes(tagId)) { track.tags.push(tagId); this.save(); }
    }

    // ============================================
    // EFECTOS DE SONIDO (comunes a todas las playlists)
    // ============================================

    getSoundEffects() {
        return this.soundEffects;
    }

    getSoundEffectById(id) {
        return this.soundEffects.find(s => s.id === id) || null;
    }

    /**
     * Añade efectos ya subidos al servidor.
     * @param {Array} files - [{ name, fileName, src }] tal como los devuelve /api/upload?type=sfx
     * @param {string|null} folderId - carpeta del soundboard donde se colocan
     */
    addSoundEffects(files, folderId = null) {
        if (!files || files.length === 0) return;
        // La carpeta pudo eliminarse mientras se subían los ficheros
        if (!this.getSoundFolderById(folderId)) folderId = null;
        for (const file of files) {
            this.soundEffects.push({
                id:       this._generateId(),
                name:     file.name,
                icon:     '🔔',
                src:      file.src,
                fileName: file.fileName,
                volume:   1,
                loop:     false,
                folderId: folderId
            });
        }
        this.save();
    }

    /** Aplica cambios parciales ({ name, icon, volume, loop, folderId }) y guarda solo si algo cambió */
    updateSoundEffect(id, changes) {
        const effect = this.getSoundEffectById(id);
        if (!effect) return;
        if (Object.keys(changes).every(k => effect[k] === changes[k])) return;
        Object.assign(effect, changes);
        this.save();
    }

    // Las operaciones sobre varios efectos hacen un único guardado: save() no espera
    // respuesta y varios seguidos podrían llegar desordenados al servidor.

    removeSoundEffects(ids) {
        this.soundEffects = this.soundEffects.filter(s => !ids.includes(s.id));
        this.save();
    }

    /** Mete los efectos en una carpeta (null = sin carpeta) */
    moveSoundEffects(ids, folderId) {
        if (!this.getSoundFolderById(folderId)) folderId = null;
        this.soundEffects.forEach(s => { if (ids.includes(s.id)) s.folderId = folderId; });
        this.save();
    }

    /** Coloca los efectos, en su orden actual, justo antes o después de otro que no esté entre ellos */
    reorderSoundEffects(ids, targetId, after) {
        const moved = this.soundEffects.filter(s => ids.includes(s.id));
        const rest  = this.soundEffects.filter(s => !ids.includes(s.id));
        const index = rest.findIndex(s => s.id === targetId);
        if (index === -1 || moved.length === 0) return;
        rest.splice(after ? index + 1 : index, 0, ...moved);
        this.soundEffects = rest;
        this.save();
    }

    // ---------- Carpetas de efectos ----------

    getSoundFolderById(id) {
        return this.soundFolders.find(f => f.id === id) || null;
    }

    /** Subcarpetas directas de una carpeta (null = nivel superior), por orden alfabético */
    getSoundSubfolders(parentId) {
        return this.soundFolders
            .filter(f => (f.parentId || null) === (parentId || null))
            .sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));
    }

    /** Carpetas desde la superior hasta la indicada, incluida ella */
    getSoundFolderPath(id) {
        const path = [];
        for (let f = this.getSoundFolderById(id); f; f = this.getSoundFolderById(f.parentId)) path.unshift(f);
        return path;
    }

    /** Ids de una carpeta y de todo lo que cuelga de ella */
    getSoundFolderTreeIds(id) {
        const ids = new Set([id]);
        this.getSoundSubfolders(id).forEach(f => this.getSoundFolderTreeIds(f.id).forEach(x => ids.add(x)));
        return ids;
    }

    // El nombre es único solo entre hermanas, como en un sistema de ficheros
    _findSubfolder(parentId, name) {
        const key = name.trim().toLowerCase();
        return this.getSoundSubfolders(parentId).find(f => f.name.toLowerCase() === key) || null;
    }

    _pushSoundFolder(name, parentId) {
        const folder = { id: this._generateId(), name: name.trim(), parentId: parentId || null };
        this.soundFolders.push(folder);
        return folder;
    }

    /** Crea una carpeta. Devuelve null si el nombre está vacío o ya existe en ese nivel. */
    createSoundFolder(name, parentId = null) {
        if (!name.trim() || this._findSubfolder(parentId, name)) return null;
        const folder = this._pushSoundFolder(name, parentId);
        this.save();
        return folder;
    }

    /**
     * Añade efectos a una ruta de carpetas, creando las que falten (un solo guardado).
     * @param {Array} files
     * @param {string[]} names - p. ej. ['Sonidos', 'Clima', 'Lluvia']
     */
    addSoundEffectsToPath(files, names) {
        if (!files || files.length === 0) return;
        let parentId = null;
        for (const name of names) {
            parentId = (this._findSubfolder(parentId, name) || this._pushSoundFolder(name, parentId)).id;
        }
        this.addSoundEffects(files, parentId);
    }

    /** Devuelve false si el nombre está vacío o lo usa otra carpeta del mismo nivel */
    renameSoundFolder(id, name) {
        const folder = this.getSoundFolderById(id);
        if (!folder || !name.trim()) return false;
        const other = this._findSubfolder(folder.parentId, name);
        if (other && other !== folder) return false;
        folder.name = name.trim();
        this.save();
        return true;
    }

    /** Elimina la carpeta y sus subcarpetas; los efectos se conservan y pasan a la carpeta superior */
    removeSoundFolder(id) {
        const folder = this.getSoundFolderById(id);
        if (!folder) return;
        const ids = this.getSoundFolderTreeIds(id);
        this.soundFolders = this.soundFolders.filter(f => !ids.has(f.id));
        this.soundEffects.forEach(s => { if (ids.has(s.folderId)) s.folderId = folder.parentId || null; });
        this.save();
    }

    // ============================================
    // CONTENIDO DE EJEMPLO
    // ============================================

    /**
     * Añade una copia propia del contenido de ejemplo publicado por el admin.
     * `exampleId` recuerda el original: lo que el usuario ya tiene no se duplica. A las
     * playlists que ya tenía solo les llegan los cambios de canciones (ver _syncExampleTracks).
     * @param {Object} example - { campaigns, soundEffects, soundFolders } de /api/example
     * @returns {{campaigns: number, updated: number, soundEffects: number}} playlists añadidas y actualizadas, y efectos añadidos
     */
    addExample(example) {
        const isNew = (list, item) => !list.some(x => x.exampleId === item.id);

        let updated = 0, changed = false;
        for (const original of example.campaigns) {
            const own = this.campaigns.find(c => c.exampleId === original.id);
            if (!own) continue;
            const before = JSON.stringify(own.examplePaths);
            if (this._syncExampleTracks(own, original, example)) updated++;
            if (JSON.stringify(own.examplePaths) !== before) changed = true;
        }

        const campaigns = example.campaigns.filter(c => isNew(this.campaigns, c)).map(c => ({
            ...c,
            id:        this._generateId(),
            exampleId: c.id,
            examplePaths: c.tracks.map(t => t.path),
            createdAt: Date.now()
        }));
        this.campaigns.push(...campaigns);
        if (!this.activeCampaignId && campaigns.length > 0) this.activeCampaignId = campaigns[0].id;

        // Id de la carpeta propia equivalente a una del ejemplo, creando la ruta que falte
        const ownFolderId = (id) => {
            const folder = example.soundFolders.find(f => f.id === id);
            if (!folder) return null;
            const parentId = ownFolderId(folder.parentId);
            return (this._findSubfolder(parentId, folder.name) || this._pushSoundFolder(folder.name, parentId)).id;
        };
        const soundEffects = example.soundEffects.filter(s => isNew(this.soundEffects, s)).map(s => ({
            ...s,
            id:        this._generateId(),
            exampleId: s.id,
            folderId:  ownFolderId(s.folderId)
        }));
        this.soundEffects.push(...soundEffects);

        if (changed || updated > 0 || campaigns.length > 0 || soundEffects.length > 0) this.save();
        return { campaigns: campaigns.length, updated, soundEffects: soundEffects.length };
    }

    /**
     * Lleva a una copia las canciones que el admin añadió o quitó desde la última vez.
     * `examplePaths` guarda lo publicado entonces: permite distinguir los cambios del admin
     * de los del usuario, cuyas canciones propias, borrados, orden y descripciones se respetan.
     * @returns {boolean} true si cambió alguna canción
     */
    _syncExampleTracks(own, original, example) {
        const published = original.tracks.map(t => t.path);
        let known = own.examplePaths;
        if (!known) {
            // Copia anterior a `examplePaths`: solo es seguro retirar audios del ejemplo que
            // ya no estén en ninguna playlist (el usuario pudo traerlos de otra)
            const all = new Set(example.campaigns.flatMap(c => c.tracks.map(t => t.path)));
            known = own.tracks
                .filter(t => (t.src || '').startsWith('/example-music/') && !all.has(t.path))
                .map(t => t.path);
        }

        const kept  = own.tracks.filter(t => published.includes(t.path) || !known.includes(t.path));
        const added = original.tracks.filter(t => !known.includes(t.path) && !kept.some(x => x.path === t.path));
        const changed = added.length > 0 || kept.length < own.tracks.length;

        own.tracks = kept.concat(added.map(t => ({
            ...t,
            tags: (t.tags || []).map(id => this._ownExampleTagId(own, original, id)).filter(Boolean)
        })));
        own.examplePaths = published;
        return changed;
    }

    /** Id del tag de la copia equivalente a uno del ejemplo (mismo id o nombre), creándolo si falta */
    _ownExampleTagId(own, original, id) {
        const tag = (original.tags || []).find(t => t.id === id);
        if (!tag) return null;
        if (!own.tags) own.tags = [];
        const same = own.tags.find(t => t.id === id)
            || own.tags.find(t => t.name.toLowerCase() === tag.name.toLowerCase());
        if (!same) own.tags.push({ ...tag });
        return (same || tag).id;
    }

    // ============================================
    // UTILS
    // ============================================

    _generateId() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }
}

window.CampaignManager = CampaignManager;
