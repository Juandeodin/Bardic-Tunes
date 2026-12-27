/**
 * App.js - Controlador principal de Bardic Tunes (v2)
 * Nueva arquitectura: playlists + biblioteca + player bar con cola
 */

// ============================================
// PASOS DEL TUTORIAL GUIADO
// ============================================
const TUTORIAL_STEPS = [
    {
        icon: '🎶',
        title: '¡Bienvenido a Bardic Tunes!',
        text: 'Tu reproductor de música para ambientar partidas de rol. Te enseñamos lo esencial en un par de minutos.<br><span class="tutorial-hint">Navega con los botones o con las flechas ← → del teclado.</span>'
    },
    {
        icon: '⚔️',
        title: 'Tus Playlists',
        text: 'Cada playlist guarda su propia biblioteca de canciones. Pulsa el botón <strong>＋</strong> para crear una nueva y escribe su nombre. Cambia de una a otra con un clic.<br><span class="tutorial-hint">Arrastra canciones de la biblioteca hasta otra playlist para copiarlas ahí (con <strong>Shift</strong>, las mueve).</span>',
        target: '.campaigns-sidebar',
        placement: 'right'
    },
    {
        icon: '📝',
        title: 'Descríbela',
        text: 'Junto al nombre de la playlist puedes escribir una <strong>descripción</strong>: para qué escena es, qué ambiente tiene… Se guarda con <strong>Enter</strong> o al pulsar fuera.<br><span class="tutorial-hint">Con <strong>Escape</strong> descartas el cambio.</span>',
        target: '#campaign-description',
        placement: 'below'
    },
    {
        icon: '📂',
        title: 'Añade Canciones',
        text: 'Sube carpetas o archivos de tu ordenador y añádelos con ➕ a la <strong>playlist activa</strong>. Con <strong>▶️</strong> puedes escuchar una canción antes de añadirla.<br><span class="tutorial-hint">Lo que subes queda guardado en «Mis canciones importadas».</span>',
        target: '#btn-add-songs',
        placement: 'below'
    },
    {
        icon: '🎵',
        title: 'La Biblioteca',
        text: 'Aquí ves las canciones de la playlist. <strong>Doble clic</strong> para reproducir, clic en su descripción para editarla y <strong>✏️</strong> para cambiarle el nombre. Haz <strong>clic</strong> en una canción para seleccionarla y añadirla a la cola, etiquetarla o eliminarla (también con el <strong>clic derecho</strong>); con <strong>Ctrl</strong> o <strong>Shift</strong> + clic seleccionas varias.<br><span class="tutorial-hint">Arrástralas para cambiar su orden.</span>',
        target: '#song-library',
        placement: 'above'
    },
    {
        icon: '🏷️',
        title: 'Etiquetas de Colores',
        text: 'Crea etiquetas con <strong>+ Tag</strong> y asígnalas con el botón 🏷️ de cada canción. <strong>Clic</strong> en una etiqueta para filtrar, <strong>✎</strong> para cambiar su nombre y color, y <strong>arrástralas</strong> para ordenarlas.<br><span class="tutorial-hint">Cada playlist tiene sus propias etiquetas.</span>',
        target: '#tags-bar',
        placement: 'below'
    },
    {
        icon: '💥',
        title: 'Efectos de Sonido',
        text: 'Abre el tablero con este botón o con la tecla <strong>E</strong> y lanza espadas, puertas o truenos <strong>encima de la música</strong>. Con <strong>⋯</strong> cambias nombre, icono y volumen, o activas el <strong>bucle</strong> para ambientes como la lluvia.<br><span class="tutorial-hint">El tablero es el mismo en todas tus playlists.</span>',
        target: '#btn-sfx',
        placement: 'below'
    },
    {
        icon: '🗂️',
        title: 'Ordena tus Efectos',
        text: 'Dentro del tablero puedes repartir los efectos en <strong>carpetas</strong>: arrástralos hasta una pestaña o sube una carpeta entera con sus subcarpetas. Con <strong>Ctrl</strong> o <strong>Shift</strong> + clic seleccionas varios para moverlos o eliminarlos a la vez.',
        target: '#btn-sfx',
        placement: 'below'
    },
    {
        icon: '🔍',
        title: 'Busca al Instante',
        text: 'Filtra por nombre, descripción o carpeta para encontrar la pista perfecta justo cuando la necesitas en la mesa.',
        target: '#search-input',
        placement: 'below'
    },
    {
        icon: '▶️',
        title: 'Controles de Reproducción',
        text: 'Play/pausa, anterior y siguiente, orden aleatorio 🔀, bucle 🔁 y una barra de progreso para saltar a cualquier punto.<br><span class="tutorial-hint">Atajos: <strong>Espacio</strong> play/pausa, <strong>P</strong> anterior, <strong>N</strong> siguiente y ← → para saltar 5 segundos.</span>',
        target: '.controls-center',
        placement: 'above'
    },
    {
        icon: '🔊',
        title: 'Volumen y Modo',
        text: 'Ajusta el volumen (↑ ↓ o <strong>M</strong> para silenciar) y elige cómo avanza la cola: <strong>Manual</strong>, <strong>Secuencial</strong> o <strong>Aleatorio</strong>.',
        target: '.controls-right',
        placement: 'above'
    },
    {
        icon: '🎶',
        title: 'La Cola de Reproducción',
        text: '<strong>Arrastra</strong> canciones desde la biblioteca hasta aquí para encolarlas. Reordénalas arrastrando los chips, o quítalas con la ✕.',
        target: '.queue-row',
        placement: 'above'
    },
    {
        icon: '📡',
        title: 'Tu Sala',
        text: 'Abre tu <strong>sala</strong> y comparte el enlace: tus jugadores oirán a la vez que tú la música y los efectos, sin necesidad de cuenta.<br><span class="tutorial-hint">El enlace es siempre el mismo, así que pueden guardarlo.</span>',
        target: '#btn-room',
        placement: 'below'
    },
    // El botón de ejemplo hace cosas distintas según la cuenta, y puede no estar
    {
        icon: '🎁',
        title: 'Contenido de Ejemplo',
        text: 'Con este botón añades a tu cuenta playlists y efectos ya preparados. Son <strong>tu copia</strong>: cámbialos como quieras.<br><span class="tutorial-hint">Púlsalo de nuevo más adelante para recibir las novedades sin perder tus cambios.</span>',
        target: '.app-header:not(.is-admin) ~ .app-body #btn-example',
        placement: 'right',
        optional: true
    },
    {
        icon: '📜',
        title: 'Publica el Ejemplo',
        text: 'Como administrador, este botón ofrece a todos los usuarios una <strong>copia de todas tus playlists y efectos</strong>. Las cuentas nuevas empiezan con ella.<br><span class="tutorial-hint">Cada publicación sustituye a la anterior.</span>',
        target: '.app-header.is-admin ~ .app-body #btn-example',
        placement: 'right',
        optional: true
    },
    {
        icon: '📖',
        title: 'Vuelve cuando quieras',
        text: '¿Te perdiste algo? Pulsa este botón en cualquier momento para repetir el tutorial desde el principio.',
        target: '#btn-tutorial',
        placement: 'below'
    },
    {
        icon: '✨',
        title: '¡Listo para la aventura!',
        text: 'Crea tu primera playlist, añade música y que las melodías acompañen tus sesiones.<br><span class="tutorial-hint">🎲 ¡Tirad iniciativa!</span>'
    }
];

document.addEventListener('DOMContentLoaded', () => {

    // ============================================
    // MÓDULOS
    // ============================================
    const player         = new AudioPlayer();
    const playlist       = new Playlist();
    const soundboard     = new Soundboard();
    const roomHost       = new RoomHost();
    const campaignMgr    = new CampaignManager();
    const configManager  = new ConfigManager();
    const userMgr        = new UserManager();
    const tutorial       = new Tutorial(TUTORIAL_STEPS);
    let   fileExplorer   = null;
    let   activeTagFilters = new Set(); // IDs de tags activos como filtro en la biblioteca
    let   selectedPaths    = new Set(); // Rutas de canciones seleccionadas (selección múltiple)
    let   visibleTrackPaths = [];       // Rutas visibles tras filtros (orden de la tabla), para selección por rango
    let   lastClickedPath  = null;      // Última fila marcada, para selección con Shift

    // ============================================
    // ELEMENTOS DEL DOM
    // ============================================
    const el = {
        btnNewCampaign:  document.getElementById('btn-new-campaign'),
        campaignsList:   document.getElementById('campaigns-list'),
        btnExample:      document.getElementById('btn-example'),
        campaignTitle:   document.getElementById('campaign-title'),
        campaignDesc:    document.getElementById('campaign-description'),
        libraryStats:    document.getElementById('library-stats'),
        searchInput:     document.getElementById('search-input'),
        btnAddSongs:     document.getElementById('btn-add-songs'),
        songLibrary:     document.getElementById('song-library'),
        selectionBar:    document.getElementById('selection-bar'),
        trackTitle:      document.getElementById('track-title'),
        trackFolder:     document.getElementById('track-folder'),
        timeCurrent:     document.getElementById('time-current'),
        timeDuration:    document.getElementById('time-duration'),
        progressBar:     document.getElementById('progress-bar'),
        progressFill:    document.getElementById('progress-fill'),
        progressHandle:  document.getElementById('progress-handle'),
        btnPlay:         document.getElementById('btn-play'),
        btnPrev:         document.getElementById('btn-prev'),
        btnNext:         document.getElementById('btn-next'),
        btnShuffle:      document.getElementById('btn-shuffle'),
        btnLoop:         document.getElementById('btn-loop'),
        btnMute:         document.getElementById('btn-mute'),
        volumeSlider:    document.getElementById('volume-slider'),
        playbackMode:    document.getElementById('playback-mode'),
        queueBar:        document.getElementById('queue-bar'),
        queueCount:      document.getElementById('queue-count'),
        btnClearQueue:   document.getElementById('btn-clear-queue'),
        modal:           document.getElementById('file-explorer-modal'),
        modalClose:      document.getElementById('modal-close'),
        modalLoadFolder: document.getElementById('modal-load-folder'),
        modalUploadFiles:document.getElementById('modal-upload-files'),
        modalFolderInput:document.getElementById('modal-folder-input'),
        modalFilesInput: document.getElementById('modal-files-input'),
        modalHint:       document.getElementById('modal-hint'),
        modalFileTree:   document.getElementById('modal-file-tree'),
        previewBar:      document.getElementById('preview-bar'),
        previewPlay:     document.getElementById('preview-play'),
        previewName:     document.getElementById('preview-name'),
        previewTime:     document.getElementById('preview-time'),
        previewProgress: document.getElementById('preview-progress'),
        previewFill:     document.getElementById('preview-fill'),
        previewHandle:   document.getElementById('preview-handle'),
        previewDuration: document.getElementById('preview-duration'),
        previewVolume:   document.getElementById('preview-volume'),
        previewClose:    document.getElementById('preview-close'),
        appBody:         document.querySelector('.app-body'),
        btnSfx:          document.getElementById('btn-sfx'),
        sfxCount:        document.getElementById('sfx-count'),
        sfxPanel:        document.getElementById('sfx-panel'),
        sfxStopAll:      document.getElementById('sfx-stop-all'),
        sfxClose:        document.getElementById('sfx-close'),
        sfxVolume:       document.getElementById('sfx-volume'),
        sfxFolders:      document.getElementById('sfx-folders'),
        sfxAddFolder:    document.getElementById('sfx-add-folder'),
        sfxFolderInput:  document.getElementById('sfx-folder-input'),
        sfxGrid:         document.getElementById('sfx-grid'),
        sfxSelectionBar: document.getElementById('sfx-selection-bar'),
        sfxAdd:          document.getElementById('sfx-add'),
        sfxFilesInput:   document.getElementById('sfx-files-input'),
        btnRoom:         document.getElementById('btn-room'),
        roomCount:       document.getElementById('room-count'),
        roomModal:       document.getElementById('room-modal'),
        roomClose:       document.getElementById('room-close'),
        roomState:       document.getElementById('room-state'),
        roomToggle:      document.getElementById('room-toggle'),
        roomLink:        document.getElementById('room-link'),
        roomCopy:        document.getElementById('room-copy'),
        roomListeners:   document.getElementById('room-listeners'),
        roomRenew:       document.getElementById('room-renew'),
    };

    // Etiqueta de la carpeta virtual donde vive la música subida por el usuario.
    // Debe coincidir con IMPORTED_FOLDER_LABEL en server.js.
    var IMPORTED_FOLDER_LABEL = 'Mis canciones importadas';

    // ============================================
    // CALLBACKS DEL PLAYER
    // ============================================
    player.onTrackLoaded = (info) => {
        el.trackTitle.textContent   = info.title;
        el.trackFolder.textContent  = info.folder || '';
        el.timeDuration.textContent = AudioPlayer.formatTime(info.duration);
        if (roomHost.isOpen && !roomSrc(player.currentTrack)) showToast('Esta canción no está en el servidor: en la sala no se oye');
        roomHost.publish();
    };

    player.onPositionChange = () => { roomHost.publish(); };

    player.onTimeUpdate = (info) => {
        el.timeCurrent.textContent      = AudioPlayer.formatTime(info.currentTime);
        el.progressFill.style.width     = info.progress + '%';
        el.progressHandle.style.left    = info.progress + '%';
    };

    player.onPlayStateChange = (isPlaying) => {
        el.btnPlay.textContent = isPlaying ? '⏸️' : '▶️';
        el.btnPlay.title       = isPlaying ? 'Pausar (Espacio)' : 'Reproducir (Espacio)';
        renderQueue();
        // Actualizar indicador de onda en la fila activa sin re-renderizar toda la tabla
        const numCell = document.querySelector('.playing-row .col-num');
        if (numCell) {
            if (isPlaying) {
                numCell.innerHTML = '<div class="playing-indicator"><span></span><span></span><span></span><span></span></div>';
            } else {
                const idx = playlist.getCurrentIndex();
                numCell.textContent = String(idx + 1);
            }
        }
        roomHost.publish();
    };

    player.onTrackEnd = () => {
        const next = playlist.onTrackEnded();
        if (next) {
            const playable = getPlayableTrack(next);
            player.loadTrack(playable);
            player.play();
        }
    };

    // ============================================
    // CALLBACKS DE LA COLA
    // ============================================
    playlist.onTrackChange = (track) => {
        const playable = getPlayableTrack(track);
        player.loadTrack(playable);
        player.play();
        renderQueue();
        renderLibrary();
    };

    playlist.onPlaylistUpdate = () => {
        renderQueue();
        renderLibrary();
    };

    playlist.onModeChange = (mode) => {
        el.playbackMode.value = mode;
        el.btnShuffle.classList.toggle('active', mode === 'shuffle');
    };

    // ============================================
    // FUNCIONES: PLAYLISTS
    // ============================================

    function renderCampaignsSidebar() {
        const campaigns = campaignMgr.getCampaigns();
        const activeId  = campaignMgr.activeCampaignId;

        if (campaigns.length === 0) {
            el.campaignsList.innerHTML = '<li class="campaigns-empty"><span>Sin playlists</span><span class="hint">Pulsa ＋ para crear una</span></li>';
            return;
        }

        el.campaignsList.innerHTML = campaigns.map(c => {
            const isActive = c.id === activeId;
            return '<li class="campaign-item ' + (isActive ? 'active' : '') + (c.exampleId ? ' from-example' : '') + '" data-id="' + c.id + '" draggable="true">' +
                '<div class="campaign-item-inner">' +
                '<span class="campaign-item-name" title="' + escapeHtml(c.name) + '">' + escapeHtml(c.name) + '</span>' +
                '<div class="campaign-item-actions">' +
                '<button class="btn-campaign-action btn-rename" data-id="' + c.id + '" title="Renombrar">✏️</button>' +
                '<button class="btn-campaign-action btn-delete" data-id="' + c.id + '" title="Eliminar">🗑️</button>' +
                '</div></div>' +
                '<div class="campaign-track-count">' + c.tracks.length + ' canciones</div>' +
                '</li>';
        }).join('');

        el.campaignsList.querySelectorAll('.campaign-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.target.closest('.campaign-item-actions')) return;
                if (e.target.contentEditable === 'true') return;
                setSfxPanelOpen(false);   // elegir playlist = querer ver sus canciones
                switchCampaign(item.dataset.id);
            });
        });

        el.campaignsList.querySelectorAll('.btn-rename').forEach(btn => {
            btn.addEventListener('click', (e) => { e.stopPropagation(); startRename(btn.dataset.id); });
        });

        el.campaignsList.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const c = campaignMgr.getCampaignById(btn.dataset.id);
                if (c && confirm('¿Eliminar la playlist "' + c.name + '"? Se borrarán sus canciones guardadas.')) {
                    campaignMgr.deleteCampaign(btn.dataset.id);
                    renderCampaignsSidebar();
                    renderLibrary();
                }
            });
        });

        // Reordenar playlists arrastrando · y recibir canciones de la biblioteca
        let draggedId = null;
        el.campaignsList.querySelectorAll('.campaign-item').forEach(item => {
            item.addEventListener('dragstart', (e) => {
                draggedId = item.dataset.id;
                item.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            });

            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                clearCampaignDropMarks();
                draggedId = null;
            });

            item.addEventListener('dragover', (e) => {
                // Canciones arrastradas desde la biblioteca: la playlist es zona de drop
                if (isTrackDrag(e)) {
                    const active = campaignMgr.getActiveCampaign();
                    if (!active || item.dataset.id === active.id) return; // no se suelta sobre sí misma
                    e.preventDefault();
                    e.dataTransfer.dropEffect = e.shiftKey ? 'move' : 'copy';
                    item.classList.add('drop-target');
                    item.classList.toggle('drop-move', e.shiftKey);
                    return;
                }

                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (item.dataset.id === draggedId) return;
                const rect = item.getBoundingClientRect();
                const after = e.clientY > rect.top + rect.height / 2;
                item.classList.toggle('drag-over-top', !after);
                item.classList.toggle('drag-over-bottom', after);
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('drag-over-top', 'drag-over-bottom', 'drop-target', 'drop-move');
            });

            item.addEventListener('drop', (e) => {
                // Canciones soltadas sobre otra playlist: copiar (o mover con Shift)
                if (isTrackDrag(e)) {
                    e.preventDefault();
                    e.stopPropagation();
                    clearCampaignDropMarks();
                    dropTracksOnCampaign(item.dataset.id, e);
                    return;
                }

                e.preventDefault();
                if (!draggedId || item.dataset.id === draggedId) return;
                const rect = item.getBoundingClientRect();
                const after = e.clientY > rect.top + rect.height / 2;
                const list = campaignMgr.getCampaigns();
                let toIndex = list.findIndex(c => c.id === item.dataset.id);
                if (after) toIndex++;
                // Compensar el hueco que deja el elemento arrastrado si va por delante
                const fromIndex = list.findIndex(c => c.id === draggedId);
                if (fromIndex < toIndex) toIndex--;
                campaignMgr.reorderCampaign(draggedId, toIndex);
                renderCampaignsSidebar();
            });
        });
    }

    // ¿Lo que se está arrastrando son canciones de la biblioteca?
    function isTrackDrag(e) {
        return e.dataTransfer.types.includes('application/bardic-tracks');
    }

    // Quita los resaltes de drop de todas las playlists de la barra lateral
    function clearCampaignDropMarks() {
        el.campaignsList.querySelectorAll('.campaign-item').forEach(function(i) {
            i.classList.remove('drag-over-top', 'drag-over-bottom', 'drop-target', 'drop-move');
        });
    }

    // Pasa las canciones arrastradas a otra playlist: copia, o mueve si se suelta con Shift
    function dropTracksOnCampaign(targetId, e) {
        var source = campaignMgr.getActiveCampaign();
        var target = campaignMgr.getCampaignById(targetId);
        if (!source || !target || targetId === source.id) return;

        var paths;
        try {
            paths = JSON.parse(e.dataTransfer.getData('application/bardic-tracks'));
        } catch (err) {
            paths = null;
        }
        if (!Array.isArray(paths) || paths.length === 0) {
            var single = e.dataTransfer.getData('application/bardic-track');
            paths = single ? [single] : [];
        }
        if (paths.length === 0) return;

        var move  = e.shiftKey;
        var added = campaignMgr.transferTracks(source.id, targetId, paths, move);

        if (move) {
            paths.forEach(function(p) { selectedPaths.delete(p); });
            lastClickedPath = null;
        }

        renderCampaignsSidebar();
        renderLibrary();
        // El ✅/➕ del explorador depende de la playlist activa: al mover cambia
        if (fileExplorer) fileExplorer.render();

        var verbo = move ? 'movida' : 'copiada';
        var msg;
        if (added === 0) {
            msg = move
                ? 'Ya estaban en «' + target.name + '» (quitadas de esta playlist)'
                : 'Ya estaban en «' + target.name + '»';
        } else {
            msg = added + ' canción' + (added !== 1 ? 'es ' + verbo + 's' : ' ' + verbo) +
                ' a «' + target.name + '»';
        }
        showToast(msg);
    }

    function switchCampaign(id) {
        campaignMgr.setActiveCampaign(id);
        // La cola NO se vacía: las canciones añadidas desde otras playlists
        // se mantienen en la cola al cambiar de playlist.
        activeTagFilters.clear();
        selectedPaths.clear();
        lastClickedPath = null;
        renderCampaignsSidebar();
        renderLibrary();
        renderQueue();
        if (fileExplorer) fileExplorer.render();
    }

    function startRename(id) {
        const item = el.campaignsList.querySelector('[data-id="' + id + '"] .campaign-item-name');
        if (!item) return;
        // Desactivar el arrastre mientras se edita para no interferir con la selección de texto
        const li = item.closest('.campaign-item');
        if (li) li.draggable = false;
        item.contentEditable = 'true';
        item.focus();
        const range = document.createRange();
        range.selectNodeContents(item);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);

        const save = () => {
            item.contentEditable = 'false';
            const name = item.textContent.trim();
            campaignMgr.renameCampaign(id, name || 'Playlist sin nombre');
            renderCampaignsSidebar();
            if (campaignMgr.activeCampaignId === id) {
                el.campaignTitle.textContent = campaignMgr.getActiveCampaign()?.name || '';
            }
        };

        item.addEventListener('blur', save, { once: true });
        item.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); item.blur(); }
            if (e.key === 'Escape') {
                item.textContent = campaignMgr.getCampaignById(id)?.name || '';
                item.blur();
            }
        });
    }

    // ============================================
    // FUNCIONES: BIBLIOTECA
    // ============================================

    /** Descripción de la playlist activa, junto a su nombre */
    function renderCampaignDescription() {
        // Mientras se escribe no se toca: la biblioteca también se repinta al cambiar de canción
        if (document.activeElement === el.campaignDesc) return;
        const campaign = campaignMgr.getActiveCampaign();
        const text     = campaign?.description || '';
        el.campaignDesc.classList.toggle('hidden', !campaign);
        el.campaignDesc.value = text;
        el.campaignDesc.title = text || 'Escribe una descripción para esta playlist';
    }

    el.campaignDesc.addEventListener('blur', function() {
        campaignMgr.updateCampaignDescription(campaignMgr.activeCampaignId, el.campaignDesc.value);
        el.campaignDesc.scrollLeft = 0;
        renderCampaignDescription();
    });
    el.campaignDesc.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') el.campaignDesc.value = campaignMgr.getActiveCampaign()?.description || '';
        if (e.key === 'Enter' || e.key === 'Escape') el.campaignDesc.blur();
    });

    function renderLibrary() {
        renderTagsBar();
        renderCampaignDescription();
        const campaign = campaignMgr.getActiveCampaign();

        if (!campaign) {
            el.campaignTitle.textContent = 'Selecciona una playlist';
            el.libraryStats.textContent  = '';
            el.searchInput.disabled      = true;
            el.btnAddSongs.disabled      = true;
            el.songLibrary.innerHTML     = '<div class="library-empty-state"><span class="empty-icon">⚔️</span><p>Sin playlist activa</p><p class="hint">Crea o selecciona una playlist en el panel izquierdo</p></div>';
            selectedPaths.clear();
            renderSelectionBar();
            return;
        }

        // Eliminar de la selección las rutas que ya no existan en la playlist
        const validPaths = new Set(campaign.tracks.map(function(t) { return t.path; }));
        Array.from(selectedPaths).forEach(function(p) { if (!validPaths.has(p)) selectedPaths.delete(p); });
        renderSelectionBar();

        el.campaignTitle.textContent = campaign.name;
        el.searchInput.disabled      = false;
        el.btnAddSongs.disabled      = false;

        const query  = el.searchInput.value.toLowerCase().trim();
        let tracks   = campaign.tracks;

        if (query) {
            tracks = tracks.filter(t =>
                t.name.toLowerCase().includes(query) ||
                (t.displayName || '').toLowerCase().includes(query) ||
                (t.description || '').toLowerCase().includes(query) ||
                (t.folder || '').toLowerCase().includes(query)
            );
        }

        if (activeTagFilters.size > 0) {
            tracks = tracks.filter(t =>
                (t.tags || []).some(function(id) { return activeTagFilters.has(id); })
            );
        }

        el.libraryStats.textContent = (query || activeTagFilters.size > 0)
            ? tracks.length + ' de ' + campaign.tracks.length + ' canciones'
            : campaign.tracks.length + ' canciones';

        if (campaign.tracks.length === 0) {
            el.songLibrary.innerHTML = '<div class="library-empty-state"><span class="empty-icon">🎵</span><p>Esta playlist no tiene canciones</p><p class="hint">Pulsa "Añadir Canciones" para importar desde tus carpetas</p></div>';
            return;
        }

        if (tracks.length === 0) {
            el.songLibrary.innerHTML = '<div class="library-empty-state"><span class="empty-icon">🔍</span><p>Sin resultados para "' + escapeHtml(query) + '"</p></div>';
            return;
        }

        const currentPath = playlist.getCurrentTrack()?.path;
        visibleTrackPaths = tracks.map(function(t) { return t.path; });

        const rows = tracks.map(function(track, i) {
            const inQueue   = playlist.hasTrack(track.path);
            const isPlaying = track.path === currentPath;
            const isSelected = selectedPaths.has(track.path);
            const queueIdx  = inQueue ? playlist.getTracks().findIndex(function(t) { return t.path === track.path; }) + 1 : null;

            const numCell = isPlaying && player.isPlaying
                ? '<div class="playing-indicator"><span></span><span></span><span></span><span></span></div>'
                : String(i + 1);

            const badge   = inQueue ? '<span class="queue-badge">#' + queueIdx + '</span>' : '';
            const folder  = track.folder ? '<div class="song-folder">' + escapeHtml(track.folder) + '</div>' : '';
            const descVal = escapeHtml(track.description || '');
            const isEmpty = !track.description ? 'empty' : '';

            // Tags de la pista
            const campaignTags = campaign.tags || [];
            const trackTagIds  = track.tags || [];
            // En el mismo orden que la barra de etiquetas
            const tagPills = campaignTags
                .filter(function(t) { return trackTagIds.includes(t.id); })
                .map(function(tag) {
                    return '<span class="tag-pill" style="background:' + tag.color + ';color:' + tagTextColor(tag.color) + '" title="' + escapeHtml(tag.name) + '">' + escapeHtml(tag.name) + '</span>';
                }).join('');
            const tagsHtml = '<div class="song-tags-row">' + tagPills +
                '<button class="btn-add-tag" data-path="' + escapeHtml(track.path) + '" title="Gestionar tags">🏷️</button>' +
                '</div>';

            return '<tr class="song-row' + (inQueue ? ' in-queue' : '') + (isPlaying ? ' playing-row' : '') + (isSelected ? ' selected' : '') + '" ' +
                'draggable="true" data-path="' + escapeHtml(track.path) + '">' +
                '<td class="col-num">' + numCell + '</td>' +
                '<td><div class="song-name-cell">' +
                '<span class="song-icon">🎵</span>' +
                '<div><div class="song-name" title="' + escapeHtml(track.name) + '">' + escapeHtml(track.displayName || track.name) + '</div>' + folder + '</div>' +
                '<button class="btn-rename-track" title="Renombrar canción" aria-label="Renombrar canción">✏️</button>' +
                badge + '</div></td>' +
                '<td><div class="description-cell ' + isEmpty + '" contenteditable="false" ' +
                'data-path="' + escapeHtml(track.path) + '" data-placeholder="Añade una descripción..." ' +
                'spellcheck="false">' + descVal + '</div></td>' +
                '<td class="col-tags">' + tagsHtml + '</td>' +
                '</tr>';
        });

        el.songLibrary.innerHTML = '<table class="song-table">' +
            '<thead class="song-table-header"><tr>' +
            '<th class="col-num">#</th>' +
            '<th class="col-name">Canción</th>' +
            '<th class="col-desc">Descripción</th>' +
            '<th class="col-tags">Etiquetas</th>' +
            '</tr></thead>' +
            '<tbody id="song-tbody">' + rows.join('') + '</tbody>' +
            '</table>';

        attachLibraryListeners(campaign);
    }

    function attachLibraryListeners(campaign) {
        const tbody = document.getElementById('song-tbody');
        if (!tbody) return;

        // Selección de filas estilo explorador de archivos:
        //   clic = seleccionar solo esta · Ctrl/Cmd+clic = añadir/quitar · Shift+clic = rango
        tbody.querySelectorAll('.song-row').forEach(function(row) {
            row.addEventListener('click', function(e) {
                // Ignorar clics sobre zonas con su propia acción
                if (e.target.closest('.description-cell') ||
                    e.target.closest('.song-name.editing') ||
                    e.target.closest('.btn-rename-track') ||
                    e.target.closest('.btn-add-tag')) return;

                var path = row.dataset.path;
                if (e.ctrlKey || e.metaKey) {
                    if (selectedPaths.has(path)) selectedPaths.delete(path);
                    else selectedPaths.add(path);
                    lastClickedPath = path;
                } else if (e.shiftKey && lastClickedPath) {
                    var from = visibleTrackPaths.indexOf(lastClickedPath);
                    var to   = visibleTrackPaths.indexOf(path);
                    if (from !== -1 && to !== -1) {
                        var lo = Math.min(from, to), hi = Math.max(from, to);
                        selectedPaths.clear();
                        for (var i = lo; i <= hi; i++) selectedPaths.add(visibleTrackPaths[i]);
                    } else {
                        selectedPaths.clear();
                        selectedPaths.add(path);
                        lastClickedPath = path;
                    }
                    // Evitar que Shift deje texto resaltado por la selección del navegador
                    var sel = window.getSelection(); if (sel) sel.removeAllRanges();
                } else {
                    selectedPaths.clear();
                    selectedPaths.add(path);
                    lastClickedPath = path;
                }
                updateSelectionUI();
            });
        });

        // Reordenar canciones solo tiene sentido con la lista completa (sin filtro)
        var canReorder = !el.searchInput.value.trim() && activeTagFilters.size === 0;
        var draggedPath = null;

        // Drag desde biblioteca hacia cola (y, sin filtro, para reordenar dentro de la playlist)
        tbody.querySelectorAll('.song-row').forEach(function(row) {
            row.addEventListener('dragstart', function(e) {
                draggedPath = row.dataset.path;
                // Si la fila forma parte de una selección múltiple, viajan todas
                // (en el orden de la biblioteca, no en el orden en que se marcaron)
                var paths = (selectedPaths.size > 1 && selectedPaths.has(row.dataset.path))
                    ? campaign.tracks.filter(function(t) { return selectedPaths.has(t.path); })
                                     .map(function(t) { return t.path; })
                    : [row.dataset.path];

                e.dataTransfer.setData('application/bardic-track', row.dataset.path);
                e.dataTransfer.setData('application/bardic-tracks', JSON.stringify(paths));
                // 'move' para reordenar en la biblioteca y para pasar a otra playlist con Shift;
                // la cola lo trata como copia igualmente
                e.dataTransfer.effectAllowed = 'copyMove';
                row.classList.add('dragging-row');
            });
            row.addEventListener('dragend', function() {
                row.classList.remove('dragging-row');
                tbody.querySelectorAll('.song-row').forEach(function(r) {
                    r.classList.remove('drag-over-top', 'drag-over-bottom');
                });
                // Por si se soltó fuera de una playlist y quedó el resalte pegado
                clearCampaignDropMarks();
                draggedPath = null;
            });

            // Clic derecho → menú de acciones (al editar texto se deja el del navegador, para copiar y pegar)
            row.addEventListener('contextmenu', function(e) {
                if (e.target.closest('.editing')) return;
                e.preventDefault();
                openTrackMenu(row.dataset.path, e.clientX, e.clientY);
            });

            // Doble clic → añadir y reproducir
            row.addEventListener('dblclick', function(e) {
                if (e.target.closest('.description-cell') || e.target.closest('.btn-add-tag') ||
                    e.target.closest('.song-name.editing') || e.target.closest('.btn-rename-track')) return;
                addTrackToQueueAndPlay(row.dataset.path);
            });

            if (!canReorder) return;

            row.addEventListener('dragover', function(e) {
                if (!draggedPath || row.dataset.path === draggedPath) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                var rect = row.getBoundingClientRect();
                var after = e.clientY > rect.top + rect.height / 2;
                row.classList.toggle('drag-over-top', !after);
                row.classList.toggle('drag-over-bottom', after);
            });

            row.addEventListener('dragleave', function() {
                row.classList.remove('drag-over-top', 'drag-over-bottom');
            });

            row.addEventListener('drop', function(e) {
                if (!draggedPath || row.dataset.path === draggedPath) return;
                e.preventDefault();
                e.stopPropagation();
                var rect = row.getBoundingClientRect();
                var after = e.clientY > rect.top + rect.height / 2;
                var allTracks = campaign.tracks;
                var toIndex   = allTracks.findIndex(function(t) { return t.path === row.dataset.path; });
                if (after) toIndex++;
                var fromIndex = allTracks.findIndex(function(t) { return t.path === draggedPath; });
                if (fromIndex < toIndex) toIndex--;
                campaignMgr.reorderTrack(campaign.id, draggedPath, toIndex);
                renderLibrary();
            });
        });

        // Botón renombrar canción
        tbody.querySelectorAll('.btn-rename-track').forEach(function(btn) {
            btn.addEventListener('click', function() { startTrackRename(btn.closest('.song-row'), campaign); });
        });

        // Descripción inline edit
        tbody.querySelectorAll('.description-cell').forEach(function(cell) {
            cell.addEventListener('click', function() {
                if (cell.contentEditable === 'true') return;
                cell.contentEditable = 'true';
                cell.classList.add('editing');
                cell.classList.remove('empty');
                cell.focus();
                const range = document.createRange();
                range.selectNodeContents(cell);
                range.collapse(false);
                window.getSelection().removeAllRanges();
                window.getSelection().addRange(range);
            });

            const saveDesc = function() {
                cell.contentEditable = 'false';
                cell.classList.remove('editing');
                const newDesc = cell.textContent.trim();
                cell.classList.toggle('empty', !newDesc);
                campaignMgr.updateTrackDescription(campaign.id, cell.dataset.path, newDesc);
            };

            cell.addEventListener('blur', saveDesc);
            cell.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); cell.blur(); }
                if (e.key === 'Escape') {
                    var orig = campaign.tracks.find(function(t) { return t.path === cell.dataset.path; });
                    cell.textContent = orig ? (orig.description || '') : '';
                    cell.blur();
                }
            });
        });

        // Botón gestionar tags
        tbody.querySelectorAll('.btn-add-tag').forEach(function(btn) {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                openTagPicker(btn, btn.dataset.path, campaign);
            });
        });
    }

    /** Edita el nombre de una canción en su propia fila */
    function startTrackRename(row, campaign) {
        const cell = row.querySelector('.song-name');
        const path = row.dataset.path;
        if (cell.contentEditable === 'true') return;
        const original = cell.textContent;
        // Sin arrastre mientras se edita, para poder seleccionar el texto con el ratón
        row.draggable = false;
        cell.contentEditable = 'true';
        cell.spellcheck = false;
        cell.classList.add('editing');
        cell.focus();
        window.getSelection().selectAllChildren(cell);

        const onKey = function(e) {
            e.stopPropagation();   // que no actúen los atajos globales
            if (e.key === 'Escape') cell.textContent = original;
            if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); cell.blur(); }
        };
        cell.addEventListener('keydown', onKey);
        cell.addEventListener('blur', function() {
            cell.removeEventListener('keydown', onKey);
            cell.contentEditable = 'false';
            cell.classList.remove('editing');
            cell.scrollLeft = 0;
            row.draggable = true;
            const name = campaignMgr.renameTrack(campaign.id, path, cell.textContent) || original;
            cell.textContent = name;
            if (name !== original) applyTrackName(path, name);
        }, { once: true });
    }

    /** Lleva el nombre nuevo a las copias de la canción: la cola, el reproductor y la sala */
    function applyTrackName(path, name) {
        const queued = playlist.getTracks().find(function(t) { return t.path === path; });
        if (queued) {
            queued.displayName = name;
            renderQueue();
        }
        if (player.currentTrack?.path === path) {
            player.currentTrack.displayName = name;
            el.trackTitle.textContent = name;
            roomHost.publish();
        }
    }

    // ============================================
    // FUNCIONES: SELECCIÓN MÚLTIPLE
    // ============================================

    function renderSelectionBar() {
        var count = selectedPaths.size;
        if (count === 0) {
            el.selectionBar.classList.add('hidden');
            el.selectionBar.innerHTML = '';
            return;
        }
        el.selectionBar.classList.remove('hidden');
        el.selectionBar.innerHTML =
            '<div class="selection-bar-inner">' +
            '<span class="selection-count">' + count + ' seleccionada' + (count !== 1 ? 's' : '') + '</span>' +
            '<button class="btn-sel btn-sel-queue" id="btn-sel-queue">➕ Añadir a la cola</button>' +
            '<button class="btn-sel btn-sel-tag" id="btn-sel-tag">🏷️ Añadir tag</button>' +
            '<button class="btn-sel btn-sel-delete" id="btn-sel-delete">🗑️ Eliminar</button>' +
            '<button class="btn-sel btn-sel-clear" id="btn-sel-clear">✕ Quitar selección</button>' +
            '</div>';

        document.getElementById('btn-sel-queue').addEventListener('click', bulkAddToQueue);
        document.getElementById('btn-sel-tag').addEventListener('click', function(e) {
            e.stopPropagation();
            openBulkTagPicker(e.currentTarget);
        });
        document.getElementById('btn-sel-delete').addEventListener('click', bulkDelete);
        document.getElementById('btn-sel-clear').addEventListener('click', clearSelection);
    }

    function clearSelection() {
        selectedPaths.clear();
        lastClickedPath = null;
        updateSelectionUI();
    }

    // Refresca el resaltado de las filas seleccionadas y la barra de acciones
    // sin reconstruir toda la tabla (preserva el doble clic, el drag, etc.)
    function updateSelectionUI() {
        var tbody = document.getElementById('song-tbody');
        if (tbody) {
            tbody.querySelectorAll('.song-row').forEach(function(row) {
                row.classList.toggle('selected', selectedPaths.has(row.dataset.path));
            });
        }
        renderSelectionBar();
    }

    function bulkAddToQueue() {
        var campaign = campaignMgr.getActiveCampaign();
        if (!campaign) return;
        // Respetar el orden de la biblioteca al encolar
        var toAdd = campaign.tracks
            .filter(function(t) { return selectedPaths.has(t.path); })
            .map(function(t) { return getPlayableTrack(t); });
        if (toAdd.length === 0) return;
        playlist.addTracks(toAdd, false); // dispara onPlaylistUpdate (cola + biblioteca)
    }

    function bulkDelete() {
        var campaign = campaignMgr.getActiveCampaign();
        if (!campaign) return;
        var count = selectedPaths.size;
        if (count === 0) return;
        if (!confirm('¿Eliminar ' + count + ' canción(es) de la playlist? También se quitarán de la cola.')) return;
        Array.from(selectedPaths).forEach(function(path) {
            campaignMgr.removeTrack(campaign.id, path);
            playlist.removeTrackByPath(path);
        });
        selectedPaths.clear();
        lastClickedPath = null;
        if (fileExplorer) fileExplorer.render();
        renderLibrary();
        renderQueue();
        renderCampaignsSidebar();
    }

    /** Menú del clic derecho: actúa sobre la selección si la canción está en ella; si no, solo sobre la canción */
    function openTrackMenu(path, x, y) {
        closeTagPicker();
        if (!selectedPaths.has(path)) {
            selectedPaths.clear();
            selectedPaths.add(path);
            lastClickedPath = path;
            updateSelectionUI();
        }

        // La tabla puede haberse reconstruido con el menú abierto: la fila se busca al usarla
        const getRow = function() {
            return Array.from(document.querySelectorAll('.song-row')).find(function(r) { return r.dataset.path === path; });
        };
        const single = selectedPaths.size === 1;
        const actions = [
            single && { icon: '▶️', label: 'Reproducir', run: function() { addTrackToQueueAndPlay(path); } },
            { icon: '➕', label: 'Añadir a la cola', run: bulkAddToQueue },
            single && { icon: '✏️', label: 'Renombrar', run: function() {
                const row = getRow();
                if (row) startTrackRename(row, campaignMgr.getActiveCampaign());
            } },
            single && { icon: '📝', label: 'Editar descripción', run: function() { getRow()?.querySelector('.description-cell').click(); } },
            { icon: '🏷️', label: 'Etiquetas', run: function() {
                openBulkTagPicker({ getBoundingClientRect: function() { return new DOMRect(x, y, 0, 0); } });
            } },
            { icon: '🗑️', label: 'Eliminar', danger: true, run: bulkDelete }
        ].filter(Boolean);

        const menu = document.createElement('div');
        menu.className = 'track-menu';
        menu.id        = 'track-menu';
        menu.setAttribute('role', 'menu');
        menu.innerHTML = actions.map(function(a) {
            return '<button class="track-menu-item' + (a.danger ? ' danger' : '') + '" role="menuitem">' +
                '<span aria-hidden="true">' + a.icon + '</span>' + a.label + '</button>';
        }).join('');
        document.body.appendChild(menu);
        menu.style.left = Math.max(8, Math.min(x, window.innerWidth  - menu.offsetWidth  - 8)) + 'px';
        menu.style.top  = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + 'px';

        const close = function() {
            document.removeEventListener('mousedown', onOutside, true);
            document.removeEventListener('scroll', close, true);
            window.removeEventListener('resize', close);
            window.removeEventListener('blur', close);
            menu.remove();
        };
        const onOutside = function(e) { if (!menu.contains(e.target)) close(); };
        document.addEventListener('mousedown', onOutside, true);
        document.addEventListener('scroll', close, true);
        window.addEventListener('resize', close);
        window.addEventListener('blur', close);

        const items = Array.from(menu.children);
        items.forEach(function(item, i) {
            item.addEventListener('click', function(e) {
                e.stopPropagation();
                close();
                actions[i].run();
            });
        });
        menu.addEventListener('contextmenu', function(e) { e.preventDefault(); });
        menu.addEventListener('keydown', function(e) {
            e.stopPropagation();   // que no actúen los atajos globales
            if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(); }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const step = e.key === 'ArrowDown' ? 1 : -1;
                items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
            }
        });
        items[0].focus({ preventScroll: true });
    }

    function openBulkTagPicker(btn) {
        closeTagPicker();
        var campaign = campaignMgr.getActiveCampaign();
        if (!campaign) return;
        var rect   = btn.getBoundingClientRect();
        var picker = document.createElement('div');
        picker.className = 'tag-picker';
        picker.id        = 'active-tag-picker';
        picker.style.left = rect.left + 'px';
        picker.style.top  = (rect.bottom + 4) + 'px';

        // Pistas seleccionadas (para saber qué tags comparten todas)
        var selectedTracks = campaign.tracks.filter(function(t) { return selectedPaths.has(t.path); });
        var sharedByAll = function(tagId) {
            return selectedTracks.length > 0 &&
                selectedTracks.every(function(t) { return (t.tags || []).includes(tagId); });
        };

        var campaignTags = campaign.tags || [];
        var html = '';
        if (campaignTags.length === 0) {
            html += '<div class="tag-picker-empty">Crea un tag con "+ Tag" en la barra superior.</div>';
        } else {
            html += campaignTags.map(function(tag) {
                var active = sharedByAll(tag.id);
                return '<div class="tag-picker-item' + (active ? ' active' : '') + '" data-tag-id="' + tag.id + '">' +
                    '<span class="tag-dot" style="background:' + tag.color + '"></span>' +
                    '<span class="tag-picker-name">' + escapeHtml(tag.name) + '</span>' +
                    (active ? '<span class="tag-check">✓</span>' : '') +
                    '</div>';
            }).join('');
        }
        html += '<div class="tag-picker-new">' +
            '<input type="text" class="tag-picker-input" placeholder="+ Nuevo tag y asignar..." maxlength="24">' +
            '</div>';
        picker.innerHTML = html;
        document.body.appendChild(picker);

        var pr = picker.getBoundingClientRect();
        if (pr.right  > window.innerWidth  - 8) picker.style.left = Math.max(8, window.innerWidth  - pr.width  - 8) + 'px';
        if (pr.bottom > window.innerHeight - 8) picker.style.top  = Math.max(8, rect.top - pr.height - 4) + 'px';

        // Si todas las seleccionadas ya tienen el tag → se lo quita a todas; si no → se lo pone a todas
        var toggleTagOnSelection = function(tagId) {
            var removeFromAll = sharedByAll(tagId);
            selectedTracks.forEach(function(t) {
                if (removeFromAll) campaignMgr.toggleTagOnTrack(campaign.id, t.path, tagId);
                else               campaignMgr.addTagToTrack(campaign.id, t.path, tagId);
            });
        };

        picker.querySelectorAll('.tag-picker-item').forEach(function(item) {
            item.addEventListener('click', function(e) {
                e.stopPropagation();
                toggleTagOnSelection(item.dataset.tagId);
                renderLibrary();
                closeTagPicker();
            });
        });

        var input = picker.querySelector('.tag-picker-input');
        input.addEventListener('keydown', function(e) {
            e.stopPropagation();
            if (e.key === 'Enter') {
                e.preventDefault();
                var name = input.value.trim();
                if (name) {
                    var newTag = campaignMgr.createTag(campaign.id, name);
                    if (newTag) selectedTracks.forEach(function(t) {
                        campaignMgr.addTagToTrack(campaign.id, t.path, newTag.id);
                    });
                }
                renderLibrary();
                closeTagPicker();
            }
            if (e.key === 'Escape') { e.preventDefault(); closeTagPicker(); }
        });
        input.addEventListener('click', function(e) { e.stopPropagation(); });

        setTimeout(function() {
            document.addEventListener('click', closeTagPicker, { once: true });
        }, 0);
    }

    // ============================================
    // FUNCIONES: TAGS
    // ============================================

    function renderTagsBar() {
        var tagsBar  = document.getElementById('tags-bar');
        if (!tagsBar) return;
        var campaign = campaignMgr.getActiveCampaign();

        if (!campaign) {
            tagsBar.classList.add('hidden');
            tagsBar.innerHTML = '';
            return;
        }

        tagsBar.classList.remove('hidden');
        var tags = campaign.tags || [];

        var chips = tags.map(function(tag) {
            var isActive = activeTagFilters.has(tag.id);
            return '<span class="tag-chip' + (isActive ? ' active' : '') + '" draggable="true" ' +
                'data-tag-id="' + tag.id + '" style="--tag-color:' + tag.color + ';--tag-text:' + tagTextColor(tag.color) + '">' +
                escapeHtml(tag.name) +
                '<button class="tag-edit" data-tag-id="' + tag.id + '" title="Editar nombre y color">✎</button>' +
                '<button class="tag-del" data-tag-id="' + tag.id + '" title="Eliminar tag">✕</button>' +
                '</span>';
        }).join('');

        var clearBtn = activeTagFilters.size > 0
            ? '<button class="btn-clear-tag-filter" id="btn-clear-tag-filter" title="Quitar filtros de tag">✕ Todos</button>'
            : '';

        tagsBar.innerHTML = '<div class="tags-bar-inner">' +
            '<span class="tags-bar-label">🏷️</span>' +
            chips + clearBtn +
            '<button class="btn-new-tag" id="btn-new-tag" title="Crear nuevo tag">+ Tag</button>' +
            '</div>';

        // Filtrar al hacer clic en un chip
        tagsBar.querySelectorAll('.tag-chip').forEach(function(chip) {
            chip.addEventListener('click', function(e) {
                if (e.target.closest('.tag-del, .tag-edit')) return;
                var tagId = chip.dataset.tagId;
                if (activeTagFilters.has(tagId)) activeTagFilters.delete(tagId);
                else activeTagFilters.add(tagId);
                renderLibrary();
            });
        });

        // Arrastrar un tag sobre otro → ocupa su sitio
        var draggedTagId = null;
        tagsBar.querySelectorAll('.tag-chip').forEach(function(chip) {
            var isTarget = function() { return draggedTagId && chip.dataset.tagId !== draggedTagId; };
            chip.addEventListener('dragstart', function(e) {
                draggedTagId = chip.dataset.tagId;
                e.dataTransfer.setData('application/bardic-tag', draggedTagId);
                e.dataTransfer.effectAllowed = 'move';
                chip.classList.add('dragging');
            });
            chip.addEventListener('dragend', function() {
                draggedTagId = null;
                chip.classList.remove('dragging');
            });
            chip.addEventListener('dragover', function(e) {
                if (!isTarget()) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                chip.classList.add('drag-over');
            });
            chip.addEventListener('dragleave', function(e) {
                if (!chip.contains(e.relatedTarget)) chip.classList.remove('drag-over');
            });
            chip.addEventListener('drop', function(e) {
                if (!isTarget()) return;
                e.preventDefault();
                campaignMgr.reorderTag(campaign.id, draggedTagId, chip.dataset.tagId);
                renderLibrary();
            });
        });

        // Editar tag
        tagsBar.querySelectorAll('.tag-edit').forEach(function(editBtn) {
            editBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                openTagEditor(editBtn, editBtn.dataset.tagId, campaign);
            });
        });

        // Eliminar tag
        tagsBar.querySelectorAll('.tag-del').forEach(function(delBtn) {
            delBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                var tagId  = delBtn.dataset.tagId;
                var tag    = tags.find(function(t) { return t.id === tagId; });
                if (!tag) return;
                var usedBy = campaign.tracks.filter(function(t) { return (t.tags || []).includes(tagId); }).length;
                var msg    = usedBy > 0
                    ? '¿Eliminar "' + tag.name + '"? Se quitará de ' + usedBy + ' canción(es).'
                    : '¿Eliminar el tag "' + tag.name + '"?';
                if (confirm(msg)) {
                    campaignMgr.deleteTag(campaign.id, tagId);
                    activeTagFilters.delete(tagId);
                    renderLibrary();
                }
            });
        });

        // Quitar todos los filtros activos
        var clearBtnEl = document.getElementById('btn-clear-tag-filter');
        if (clearBtnEl) {
            clearBtnEl.addEventListener('click', function() {
                activeTagFilters.clear();
                renderLibrary();
            });
        }

        // Crear nuevo tag (inline input)
        var btnNewTag = document.getElementById('btn-new-tag');
        if (btnNewTag) {
            btnNewTag.addEventListener('click', function() {
                var inner = tagsBar.querySelector('.tags-bar-inner');
                if (inner.querySelector('.tag-new-input')) return;
                var inputEl = document.createElement('input');
                inputEl.type        = 'text';
                inputEl.className   = 'tag-new-input';
                inputEl.placeholder = 'Nombre del tag...';
                inputEl.maxLength   = 24;
                btnNewTag.replaceWith(inputEl);
                inputEl.focus();
                var saveTag = function() {
                    var name = inputEl.value.trim();
                    if (name) campaignMgr.createTag(campaign.id, name);
                    renderLibrary();
                };
                inputEl.addEventListener('blur', saveTag);
                inputEl.addEventListener('keydown', function(e) {
                    e.stopPropagation();
                    if (e.key === 'Enter') { e.preventDefault(); inputEl.blur(); }
                    if (e.key === 'Escape') { inputEl.value = ''; inputEl.blur(); }
                });
            });
        }
    }

    function closeTagPicker() {
        var existing = document.getElementById('active-tag-picker');
        if (existing) existing.remove();
    }

    // Texto legible sobre el color del tag: oscuro si el color es claro
    function tagTextColor(color) {
        var n = parseInt(color.slice(1), 16);
        var brillo = (n >> 16) * 0.299 + (n >> 8 & 255) * 0.587 + (n & 255) * 0.114;
        return brillo > 160 ? '#1e1a14' : '#fff';
    }

    // Editor de nombre y color. Solo se aplica al guardar; Escape o un clic fuera lo descartan.
    function openTagEditor(btn, tagId, campaign) {
        closeTagPicker();
        document.removeEventListener('click', closeTagPicker);
        var tag = (campaign.tags || []).find(function(t) { return t.id === tagId; });
        if (!tag) return;

        var form = document.createElement('form');
        form.className = 'tag-picker tag-editor';
        form.id        = 'active-tag-picker';
        form.innerHTML =
            '<input type="text" class="tag-picker-input" aria-label="Nombre del tag" maxlength="24" value="' + escapeHtml(tag.name) + '">' +
            '<div class="tag-colors">' +
            CampaignManager.TAG_COLORS.map(function(color) {
                return '<button type="button" class="tag-color" data-color="' + color + '" style="background:' + color + '" title="' + color + '"></button>';
            }).join('') +
            '<input type="color" class="tag-color-custom" title="Otro color" aria-label="Otro color">' +
            '</div>' +
            '<button type="submit" class="tag-editor-save">Guardar</button>';
        document.body.appendChild(form);

        var rect = btn.getBoundingClientRect();
        form.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - form.offsetWidth - 8)) + 'px';
        form.style.top  = (rect.bottom + 6) + 'px';

        var nameInput   = form.querySelector('.tag-picker-input');
        var customInput = form.querySelector('.tag-color-custom');
        var swatches    = form.querySelectorAll('.tag-color');
        var setColor = function(color) {
            customInput.value = color;
            var inPalette = false;
            swatches.forEach(function(s) {
                var selected = s.dataset.color === color;
                inPalette = inPalette || selected;
                s.classList.toggle('selected', selected);
                s.setAttribute('aria-pressed', selected);
            });
            customInput.classList.toggle('selected', !inPalette);
        };
        setColor(tag.color);
        swatches.forEach(function(s) {
            s.addEventListener('click', function() { setColor(s.dataset.color); });
        });
        customInput.addEventListener('input', function() { setColor(customInput.value); });

        form.addEventListener('submit', function(e) {
            e.preventDefault();
            var name = nameInput.value.trim();
            if (!campaignMgr.updateTag(campaign.id, tagId, { name: name, color: customInput.value })) {
                showToast(name ? 'Ya existe el tag «' + name + '»' : 'Escribe un nombre para el tag');
                nameInput.focus();
                return;
            }
            closeTagPicker();
            renderLibrary();
        });
        form.addEventListener('keydown', function(e) {
            e.stopPropagation();   // que no actúen los atajos globales
            if (e.key === 'Escape') { e.preventDefault(); closeTagPicker(); }
        });

        // mousedown y no click: seleccionar el nombre arrastrando hasta fuera no debe cerrarlo
        var onOutside = function(e) {
            if (form.isConnected && form.contains(e.target)) return;
            document.removeEventListener('mousedown', onOutside, true);
            form.remove();
        };
        document.addEventListener('mousedown', onOutside, true);

        nameInput.focus();
        nameInput.select();
    }

    function openTagPicker(btn, trackPath, campaign) {
        closeTagPicker();
        var rect   = btn.getBoundingClientRect();
        var picker = document.createElement('div');
        picker.className = 'tag-picker';
        picker.id        = 'active-tag-picker';
        picker.style.left = rect.left + 'px';
        picker.style.top  = (rect.bottom + 4) + 'px';

        var campaignTags = campaign.tags || [];
        var track        = campaign.tracks.find(function(t) { return t.path === trackPath; });
        var trackTagIds  = track ? (track.tags || []) : [];

        var html = '';
        if (campaignTags.length === 0) {
            html += '<div class="tag-picker-empty">Crea un tag con "+ Tag" en la barra superior.</div>';
        } else {
            html += campaignTags.map(function(tag) {
                var active = trackTagIds.includes(tag.id);
                return '<div class="tag-picker-item' + (active ? ' active' : '') + '" data-tag-id="' + tag.id + '">' +
                    '<span class="tag-dot" style="background:' + tag.color + '"></span>' +
                    '<span class="tag-picker-name">' + escapeHtml(tag.name) + '</span>' +
                    (active ? '<span class="tag-check">✓</span>' : '') +
                    '</div>';
            }).join('');
        }

        html += '<div class="tag-picker-new">' +
            '<input type="text" class="tag-picker-input" placeholder="+ Nuevo tag y asignar..." maxlength="24">' +
            '</div>';

        picker.innerHTML = html;
        document.body.appendChild(picker);

        // Ajustar posición si se sale del viewport
        var pr = picker.getBoundingClientRect();
        if (pr.right  > window.innerWidth  - 8) picker.style.left = Math.max(8, window.innerWidth  - pr.width  - 8) + 'px';
        if (pr.bottom > window.innerHeight - 8) picker.style.top  = Math.max(8, rect.top - pr.height - 4) + 'px';

        // Toggle tag existente
        picker.querySelectorAll('.tag-picker-item').forEach(function(item) {
            item.addEventListener('click', function(e) {
                e.stopPropagation();
                campaignMgr.toggleTagOnTrack(campaign.id, trackPath, item.dataset.tagId);
                renderLibrary();
                closeTagPicker();
            });
        });

        // Crear nuevo tag y asignarlo directamente
        var input = picker.querySelector('.tag-picker-input');
        input.addEventListener('keydown', function(e) {
            e.stopPropagation();
            if (e.key === 'Enter') {
                e.preventDefault();
                var name = input.value.trim();
                if (name) {
                    var newTag = campaignMgr.createTag(campaign.id, name);
                    if (newTag) campaignMgr.addTagToTrack(campaign.id, trackPath, newTag.id);
                }
                renderLibrary();
                closeTagPicker();
            }
            if (e.key === 'Escape') { e.preventDefault(); closeTagPicker(); }
        });
        input.addEventListener('click', function(e) { e.stopPropagation(); });

        // Cerrar al hacer clic fuera
        setTimeout(function() {
            document.addEventListener('click', closeTagPicker, { once: true });
        }, 0);
    }

    // ============================================
    // FUNCIONES: COLA
    // ============================================

    function renderQueue() {
        const tracks = playlist.getTracks();
        const ci     = playlist.getCurrentIndex();

        el.queueCount.textContent = tracks.length > 0
            ? tracks.length + ' canción' + (tracks.length !== 1 ? 'es' : '')
            : 'vacía';

        if (tracks.length === 0) {
            el.queueBar.innerHTML = '<span class="queue-drop-hint">Arrastra canciones desde la biblioteca para añadirlas a la cola</span>';
            return;
        }

        el.queueBar.innerHTML = tracks.map(function(track, i) {
            const isPlaying = i === ci;
            const chipIcon  = isPlaying && player.isPlaying
                ? '<span class="playing-indicator" style="height:12px"><span></span><span></span><span></span></span>'
                : '🎵';
            return '<div class="queue-chip' + (isPlaying ? ' playing-chip' : '') + '" ' +
                'data-index="' + i + '" data-path="' + escapeHtml(track.path) + '" draggable="true" ' +
                'title="' + escapeHtml(track.name) + '">' +
                '<span class="chip-icon">' + chipIcon + '</span>' +
                '<span class="chip-name">' + escapeHtml(track.displayName || track.name) + '</span>' +
                '<button class="chip-remove" data-path="' + escapeHtml(track.path) + '" title="Quitar">✕</button>' +
                '</div>';
        }).join('');

        attachQueueListeners();
    }

    function attachQueueListeners() {
        el.queueBar.querySelectorAll('.queue-chip').forEach(function(chip) {
            // Clic → reproducir
            chip.addEventListener('click', function(e) {
                if (e.target.closest('.chip-remove')) return;
                playlist.playTrack(parseInt(chip.dataset.index));
            });

            // Quitar
            chip.querySelector('.chip-remove').addEventListener('click', function(e) {
                e.stopPropagation();
                playlist.removeTrackByPath(chip.dataset.path);
            });

            // Drag para reordenar dentro de la cola
            chip.addEventListener('dragstart', function(e) {
                e.dataTransfer.setData('application/bardic-queue-index', chip.dataset.index);
                e.dataTransfer.effectAllowed = 'move';
                chip.classList.add('dragging-chip');
            });
            chip.addEventListener('dragend', function() { chip.classList.remove('dragging-chip'); });

            chip.addEventListener('dragover', function(e) {
                e.preventDefault();
                e.stopPropagation();
                chip.classList.add('drag-over-chip');
            });
            chip.addEventListener('dragleave', function() { chip.classList.remove('drag-over-chip'); });

            chip.addEventListener('drop', function(e) {
                e.preventDefault();
                e.stopPropagation();
                chip.classList.remove('drag-over-chip');

                var fromIdx = e.dataTransfer.getData('application/bardic-queue-index');
                if (fromIdx !== '') {
                    var from = parseInt(fromIdx);
                    var to   = parseInt(chip.dataset.index);
                    if (!isNaN(from) && from !== to) playlist.moveTrack(from, to);
                } else {
                    var path = e.dataTransfer.getData('application/bardic-track');
                    if (path) addTrackToQueue(path);
                }
            });
        });
    }

    // ============================================
    // HELPERS DE TRACKS
    // ============================================

    // Las canciones de carpetas del servidor guardadas con versiones antiguas tienen la URL
    // sin codificar, y con «#» o «%» no suenan: se usa la del explorador que le corresponde.
    function currentSrc(src) {
        if (!src || !fileExplorer || !src.startsWith('/absolute-music/')) return src;
        var files = fileExplorer.files;
        if (files.some(function(f) { return f.src === src; })) return src;
        var match = files.find(function(f) {
            return f.src && f.src.startsWith('/absolute-music/') && decodeURIComponent(f.src) === src;
        });
        return match ? match.src : src;
    }

    function getPlayableTrack(campaignTrack) {
        var explorerFile = fileExplorer
            ? fileExplorer.files.find(function(f) { return f.path === campaignTrack.path; })
            : null;
        return Object.assign({}, campaignTrack, {
            file: explorerFile ? explorerFile.file : null,
            src:  currentSrc(campaignTrack.src),
            displayName: campaignTrack.displayName || campaignTrack.name
        });
    }

    function addTrackToQueue(path) {
        var campaign = campaignMgr.getActiveCampaign();
        if (!campaign) return;
        var track = campaign.tracks.find(function(t) { return t.path === path; });
        if (!track) return;
        playlist.addTrack(getPlayableTrack(track));
    }

    function addTrackToQueueAndPlay(path) {
        addTrackToQueue(path);
        var idx = playlist.getTracks().findIndex(function(t) { return t.path === path; });
        if (idx !== -1) playlist.playTrack(idx);
    }

    // ============================================
    // MODAL: EXPLORADOR DE ARCHIVOS
    // ============================================

    function initFileExplorer() {
        fileExplorer = new FileExplorer(el.modalFileTree);

        fileExplorer.checkInPlaylist = function(path) {
            var campaign = campaignMgr.getActiveCampaign();
            return campaign ? campaignMgr.hasTrack(campaign.id, path) : false;
        };

        fileExplorer.onAddTrack = function(track) {
            var campaign = campaignMgr.getActiveCampaign();
            if (!campaign) return;
            campaignMgr.addTracks(campaign.id, [track]);
            fileExplorer.render();
            renderLibrary();
            renderCampaignsSidebar();
        };

        fileExplorer.onRemoveTrack = function(track) {
            var campaign = campaignMgr.getActiveCampaign();
            if (!campaign) return;
            campaignMgr.removeTrack(campaign.id, track.path);
            playlist.removeTrackByPath(track.path);
            fileExplorer.render();
            renderLibrary();
            renderCampaignsSidebar();
        };

        fileExplorer.onAddFolder = function(folderPath, files) {
            var campaign = campaignMgr.getActiveCampaign();
            if (!campaign) return;
            campaignMgr.addTracks(campaign.id, files);
            fileExplorer.render();
            renderLibrary();
            renderCampaignsSidebar();
        };

        fileExplorer.onRemoveFolder = function(folderPath, files) {
            var campaign = campaignMgr.getActiveCampaign();
            if (!campaign) return;
            files.forEach(function(f) {
                campaignMgr.removeTrack(campaign.id, f.path);
                playlist.removeTrackByPath(f.path);
            });
            fileExplorer.render();
            renderLibrary();
            renderCampaignsSidebar();
        };

        fileExplorer.onFilesLoaded = function(files) {
            console.log('📂 ' + files.length + ' archivos cargados en el explorador');
        };

        fileExplorer.onDeleteFile = function(track) {
            deleteImportedTrack(track);
        };

        // Preescucha: botón ▶️ de cada fila y doble clic sobre la canción
        fileExplorer.onPreviewTrack = startPreview;
        fileExplorer.onFileSelect = function(file, playNow) {
            if (playNow) startPreview(file);
        };

        configManager.onFolderLoaded = function(folderName, files) {
            fileExplorer.addFilesFromConfig(files, folderName);
        };
        configManager.onAllFoldersLoaded = function(all) {
            if (all.length > 0) console.log('✅ ' + all.length + ' archivos de música disponibles');
        };
        if (configManager.hasFoldersConfigured()) configManager.loadAllFolders();

        // Cargar la música que este usuario ya subió al servidor
        loadMyUploads();
    }

    // ============================================
    // MÚSICA IMPORTADA (subida al servidor por usuario)
    // ============================================

    function setUploadStatus(text) {
        if (el.modalHint) el.modalHint.textContent = text;
    }

    // Trae del servidor la música que el usuario subió previamente y la
    // muestra en el explorador bajo «Mis canciones importadas».
    function loadMyUploads() {
        fetch('/api/my-uploads', {
            headers: { 'Authorization': 'Bearer ' + userMgr.getToken() }
        })
            .then(function(r) { return r.ok ? r.json() : { files: [] }; })
            .then(function(data) {
                if (data.files && data.files.length > 0) {
                    fileExplorer.addFilesFromConfig(data.files, IMPORTED_FOLDER_LABEL);
                }
            })
            .catch(function(e) { console.error('Error cargando música importada:', e); });
    }

    // Se queda con los ficheros cuya extensión de audio está soportada
    function filterAudioFiles(fileList) {
        var exts = fileExplorer.supportedFormats;
        return Array.prototype.filter.call(fileList, function(f) {
            var i = f.name.lastIndexOf('.');
            return i !== -1 && exts.indexOf(f.name.slice(i).toLowerCase()) !== -1;
        });
    }

    // Envía ficheros al servidor uno a uno, como cuerpo crudo con su nombre en la
    // cabecera X-File-Name. Devuelve los metadatos de los que se subieron bien.
    async function sendAudioFiles(files, url, onProgress) {
        var uploaded = [];
        for (var i = 0; i < files.length; i++) {
            var file = files[i];
            onProgress(i + 1, file);
            try {
                var res = await fetch(url, {
                    method:  'POST',
                    headers: {
                        'Authorization': 'Bearer ' + userMgr.getToken(),
                        'X-File-Name':   encodeURIComponent(file.name)
                    },
                    body: file
                });
                if (res.ok) uploaded.push(await res.json());
                else console.error('Fallo al subir', file.name, res.status);
            } catch (e) {
                console.error('Error al subir', file.name, e);
            }
        }
        return uploaded;
    }

    // Sube música a la carpeta del usuario y la añade al explorador
    async function uploadImportedFiles(fileList) {
        var files = filterAudioFiles(fileList);
        if (files.length === 0) {
            setUploadStatus('Ningún archivo de audio válido seleccionado.');
            return;
        }

        var uploaded = await sendAudioFiles(files, '/api/upload', function(n, file) {
            setUploadStatus('Subiendo ' + n + ' de ' + files.length + '… (' + file.name + ')');
        });

        if (uploaded.length > 0) {
            fileExplorer.addFilesFromConfig(uploaded, IMPORTED_FOLDER_LABEL);
        }
        setUploadStatus(uploaded.length === files.length
            ? '✓ ' + uploaded.length + ' canción(es) subidas a «Mis canciones importadas».'
            : uploaded.length + ' de ' + files.length + ' subidas (algunas fallaron).');
    }

    // Borra permanentemente un fichero importado: del servidor, del explorador
    // y de todas las playlists que lo referencien.
    function deleteImportedTrack(track) {
        if (!confirm('¿Borrar «' + (track.displayName || track.name) + '» de tu música importada? '
            + 'Se quitará también de las playlists que la usen.')) return;

        // Si es la que está sonando en la preescucha, pararla antes de borrarla
        if (previewPath === track.path) stopPreview();

        fetch('/api/upload?file=' + encodeURIComponent(track.fileName || ''), {
            method:  'DELETE',
            headers: { 'Authorization': 'Bearer ' + userMgr.getToken() }
        })
            .then(function(r) { return r.ok ? r.json() : Promise.reject(r.status); })
            .then(function() {
                // Quitar de todas las playlists
                campaignMgr.getCampaigns().forEach(function(c) {
                    campaignMgr.removeTrack(c.id, track.path);
                });
                playlist.removeTrackByPath(track.path);
                fileExplorer.removeFileByPath(track.path);
                renderLibrary();
                renderCampaignsSidebar();
                renderQueue();
            })
            .catch(function(e) { console.error('No se pudo borrar la canción importada:', e); });
    }

    // ============================================
    // PREESCUCHA (MODAL)
    // ============================================
    // Audio propio, independiente del reproductor principal: no se usa AudioPlayer
    // porque esa clase comparte las claves de localStorage (volumen/mute/loop) y
    // escribe objectUrl dentro del track, lo que pisaría al player de la playlist.

    var previewAudio     = new Audio();
    var previewPath      = null;   // path del fichero en preescucha
    var previewObjectUrl = null;   // objectURL propio, a revocar al cambiar o parar
    var resumeMainAfter  = false;  // ¿el reproductor principal sonaba al empezar?
    var isDraggingPreview = false; // ¿se está arrastrando la barra de progreso?

    // Volumen propio para no pisar el del reproductor principal
    var savedPreviewVol = localStorage.getItem('bardicTunes_previewVolume');
    previewAudio.volume = savedPreviewVol !== null ? parseFloat(savedPreviewVol) : player.getVolume();
    el.previewVolume.value = previewAudio.volume * 100;

    // Resuelve el origen del audio igual que AudioPlayer.loadTrack()
    function previewSrc(file) {
        if (file.file instanceof File) {
            previewObjectUrl = URL.createObjectURL(file.file);
            return previewObjectUrl;
        }
        return file.src || file.path || null;
    }

    function revokePreviewUrl() {
        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = null;
        }
    }

    function startPreview(file) {
        if (!file) return;

        // Ya es la que suena: alternar play/pausa
        if (previewPath === file.path) {
            if (previewAudio.paused) previewAudio.play().catch(function(e) {
                console.error('Error en la preescucha:', e);
            });
            else previewAudio.pause();
            return;
        }

        revokePreviewUrl();
        var src = previewSrc(file);
        if (!src) {
            console.error('No se puede preescuchar el archivo:', file);
            return;
        }

        // Pausar el reproductor principal para no oír dos canciones a la vez
        if (player.isPlaying) {
            player.pause();
            resumeMainAfter = true;
        }

        previewPath = file.path;
        previewAudio.src = src;
        previewAudio.load();
        previewAudio.play().catch(function(e) { console.error('Error en la preescucha:', e); });

        el.previewName.textContent     = file.displayName || file.name;
        el.previewName.title           = file.folder || '';
        el.previewTime.textContent     = '0:00';
        el.previewDuration.textContent = '0:00';
        el.previewFill.style.width     = '0%';
        el.previewHandle.style.left    = '0%';
        el.previewBar.classList.remove('hidden');

        if (fileExplorer) fileExplorer.setPreviewing(file.path);
    }

    function stopPreview() {
        if (!previewPath) return;
        previewPath = null;           // antes de vaciar el src: silencia el handler de error
        previewAudio.pause();
        previewAudio.removeAttribute('src');
        previewAudio.load();          // corta la descarga en curso
        revokePreviewUrl();

        el.previewBar.classList.add('hidden');
        if (fileExplorer) fileExplorer.setPreviewing(null);

        // Devolver el mando al reproductor principal si estaba sonando
        if (resumeMainAfter) {
            resumeMainAfter = false;
            player.play();
        }
    }

    previewAudio.addEventListener('loadedmetadata', function() {
        el.previewDuration.textContent = AudioPlayer.formatTime(previewAudio.duration);
    });

    previewAudio.addEventListener('timeupdate', function() {
        if (isDraggingPreview) return;
        var pct = (previewAudio.currentTime / previewAudio.duration) * 100 || 0;
        el.previewTime.textContent  = AudioPlayer.formatTime(previewAudio.currentTime);
        el.previewFill.style.width  = pct + '%';
        el.previewHandle.style.left = pct + '%';
    });

    previewAudio.addEventListener('ended', stopPreview);

    previewAudio.addEventListener('play', function() {
        el.previewPlay.textContent = '⏸️';
        if (fileExplorer) fileExplorer.setPreviewPlaying(true);
    });

    previewAudio.addEventListener('pause', function() {
        el.previewPlay.textContent = '▶️';
        if (fileExplorer) fileExplorer.setPreviewPlaying(false);
    });

    previewAudio.addEventListener('error', function() {
        // Ignorar el error que provoca vaciar el src al parar la preescucha
        if (!previewPath) return;
        console.error('Error al preescuchar:', previewPath);
    });

    el.previewPlay.addEventListener('click', function() {
        if (!previewPath) return;
        if (previewAudio.paused) previewAudio.play().catch(function(e) {
            console.error('Error en la preescucha:', e);
        });
        else previewAudio.pause();
    });

    el.previewClose.addEventListener('click', stopPreview);

    el.previewVolume.addEventListener('input', function(e) {
        var vol = e.target.value / 100;
        previewAudio.volume = vol;
        localStorage.setItem('bardicTunes_previewVolume', vol.toString());
    });

    // Barra de progreso de la preescucha (mismo patrón que la del reproductor)
    function seekPreviewFromEvent(e) {
        if (isNaN(previewAudio.duration)) return;
        var rect = el.previewProgress.getBoundingClientRect();
        var pct  = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        previewAudio.currentTime    = pct * previewAudio.duration;
        el.previewTime.textContent  = AudioPlayer.formatTime(previewAudio.currentTime);
        el.previewFill.style.width  = (pct * 100) + '%';
        el.previewHandle.style.left = (pct * 100) + '%';
    }

    el.previewProgress.addEventListener('mousedown', function(e) {
        if (!previewPath) return;
        isDraggingPreview = true;
        el.previewProgress.classList.add('dragging');
        seekPreviewFromEvent(e);
    });
    document.addEventListener('mousemove', function(e) { if (isDraggingPreview) seekPreviewFromEvent(e); });
    document.addEventListener('mouseup', function() {
        if (isDraggingPreview) {
            isDraggingPreview = false;
            el.previewProgress.classList.remove('dragging');
        }
    });

    function openModal() {
        if (!campaignMgr.getActiveCampaign()) return;
        el.modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        if (fileExplorer) fileExplorer.render();
    }

    function closeModal() {
        stopPreview();   // cubre el botón ✕, el clic fuera y la tecla Escape
        el.modal.classList.add('hidden');
        document.body.style.overflow = '';
    }

    el.btnAddSongs.addEventListener('click', openModal);
    el.modalClose.addEventListener('click', closeModal);
    el.modal.addEventListener('click', function(e) { if (e.target === el.modal) closeModal(); });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && !el.modal.classList.contains('hidden')) closeModal();
    });

    el.modalLoadFolder.addEventListener('click', function() { el.modalFolderInput.click(); });
    el.modalUploadFiles.addEventListener('click', function() { el.modalFilesInput.click(); });

    function onPickFiles(e) {
        if (e.target.files.length > 0) uploadImportedFiles(e.target.files);
        e.target.value = ''; // permite volver a elegir la misma carpeta/archivos
    }
    el.modalFolderInput.addEventListener('change', onPickFiles);
    el.modalFilesInput.addEventListener('change', onPickFiles);

    // ============================================
    // EFECTOS DE SONIDO (SOUNDBOARD)
    // ============================================

    var SFX_ICONS = ['⚔️', '🏹', '🛡️', '💥', '🔥', '⚡', '🌧️', '🌊', '💨', '🚪', '🔔', '🍺',
                     '🐺', '🐉', '🐴', '👻', '💀', '✨', '📜', '🪙', '👣', '😱', '👏', '🎲'];
    var SFX_PANEL_KEY  = 'bardicTunes_sfxPanelOpen';
    var SFX_FOLDER_KEY = 'bardicTunes_sfxFolder';
    var sfxEditor     = null;    // { id, close } del popover de edición abierto
    var sfxUploading  = false;
    var draggedSfxIds = [];      // efectos que se están arrastrando
    var selectedSfxIds = new Set();
    var lastSelectedSfxId = null;   // origen del rango de Shift+clic

    // La zona central muestra los efectos o la biblioteca, nunca ambos
    function isSfxPanelOpen() {
        return !el.sfxPanel.classList.contains('hidden');
    }

    function setSfxPanelOpen(open) {
        closeSfxEditor();
        clearSfxSelection();
        el.sfxPanel.classList.toggle('hidden', !open);
        el.appBody.classList.toggle('sfx-open', open);
        el.btnSfx.setAttribute('aria-expanded', String(open));
        localStorage.setItem(SFX_PANEL_KEY, String(open));
    }

    // ---------- Carpetas (pestañas) ----------

    // Carpeta abierta; null = «Todos» (también si la recordada ya no existe)
    function getOpenSfxFolder() {
        return campaignMgr.getSoundFolderById(localStorage.getItem(SFX_FOLDER_KEY));
    }

    function openSfxFolder(id) {
        closeSfxEditor();
        if (id) localStorage.setItem(SFX_FOLDER_KEY, id);
        else    localStorage.removeItem(SFX_FOLDER_KEY);
        renderSfxPanel();
    }

    // Efectos de una carpeta y de sus subcarpetas (null = todos)
    function getSfxInFolder(folder) {
        var effects = campaignMgr.getSoundEffects();
        if (!folder) return effects;
        var ids = campaignMgr.getSoundFolderTreeIds(folder.id);
        return effects.filter(function(s) { return ids.has(s.folderId); });
    }

    // Una fila por nivel: la primera con las carpetas superiores y, debajo, las
    // subcarpetas de cada carpeta abierta. Así se salta entre hermanas con un clic.
    function renderSfxFolders() {
        var open = getOpenSfxFolder();
        var path = open ? campaignMgr.getSoundFolderPath(open.id) : [];
        el.sfxFolders.innerHTML = '';

        [null].concat(path).forEach(function(parent) {
            var parentId = parent ? parent.id : null;
            var folders  = campaignMgr.getSoundSubfolders(parentId);
            if (parent && folders.length === 0) return;

            var row = document.createElement('div');
            row.className = 'sfx-folder-row';
            if (!parent) row.appendChild(buildSfxFolderTab(null, open, path));
            folders.forEach(function(f) { row.appendChild(buildSfxFolderTab(f, open, path)); });

            var btnNew = document.createElement('button');
            btnNew.className   = 'btn-new-tag';
            btnNew.textContent = '+ Carpeta';
            btnNew.title       = parent ? 'Crear una carpeta dentro de «' + parent.name + '»' : 'Crear una carpeta de efectos';
            btnNew.addEventListener('click', function() { askNewSfxFolder(btnNew, parentId); });
            row.appendChild(btnNew);
            el.sfxFolders.appendChild(row);
        });
    }

    function buildSfxFolderTab(folder, open, path) {
        var isOpen = folder === open;
        var count  = getSfxInFolder(folder).length;

        var tab = document.createElement('div');
        tab.className  = 'sfx-folder' + (isOpen ? ' active' : (path.indexOf(folder) !== -1 ? ' in-path' : ''));
        tab.dataset.id = folder ? folder.id : '';
        tab.innerHTML  =
            '<button class="sfx-folder-open"' + (isOpen ? ' aria-current="true"' : '') + '>' +
            '<span>' + (folder ? '📁' : '🗂️') + '</span><span class="sfx-folder-name"></span>' +
            '<span class="sfx-folder-count">' + count + '</span></button>' +
            (folder && isOpen
                ? '<button class="sfx-folder-action sfx-folder-sub" title="Crear una carpeta dentro">＋</button>' +
                  '<button class="sfx-folder-action sfx-folder-rename" title="Renombrar carpeta">✏️</button>' +
                  '<button class="sfx-folder-action sfx-folder-delete" title="Eliminar carpeta">✕</button>'
                : '');
        tab.querySelector('.sfx-folder-name').textContent = folder ? folder.name : 'Todos';
        if (folder) tab.title = folder.name;

        tab.querySelector('.sfx-folder-open').addEventListener('click', function() {
            openSfxFolder(folder ? folder.id : null);
        });
        if (folder && isOpen) {
            tab.querySelector('.sfx-folder-sub').addEventListener('click', function() {
                // El campo aparece junto a la pestaña, que sigue a la vista
                var slot = document.createElement('span');
                tab.after(slot);
                askNewSfxFolder(slot, folder.id);
            });
            tab.querySelector('.sfx-folder-rename').addEventListener('click', function() {
                askSfxFolderName(tab, folder.name, function(name) {
                    return campaignMgr.renameSoundFolder(folder.id, name);
                });
            });
            tab.querySelector('.sfx-folder-delete').addEventListener('click', function() {
                var parent = campaignMgr.getSoundFolderById(folder.parentId);
                var hasSub = campaignMgr.getSoundSubfolders(folder.id).length > 0;
                var msg = '¿Eliminar la carpeta «' + folder.name + '»' + (hasSub ? ' y sus subcarpetas' : '') + '?' +
                    (count > 0 ? ' Sus efectos no se borran: pasan a «' + (parent ? parent.name : 'Todos') + '».' : '');
                if (!confirm(msg)) return;
                campaignMgr.removeSoundFolder(folder.id);
                openSfxFolder(parent ? parent.id : null);
            });
        }

        // Soltar efectos sobre la pestaña los mete en la carpeta («Todos» los saca de la suya)
        tab.addEventListener('dragover', function(e) {
            if (draggedSfxIds.length === 0) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            tab.classList.add('drop-target');
        });
        tab.addEventListener('dragleave', function(e) {
            if (!tab.contains(e.relatedTarget)) tab.classList.remove('drop-target');
        });
        tab.addEventListener('drop', function(e) {
            if (draggedSfxIds.length === 0) return;
            e.preventDefault();
            moveSfx(draggedSfxIds, folder ? folder.id : null);
            draggedSfxIds = [];
        });
        return tab;
    }

    // Pide el nombre de una carpeta nueva y la abre
    function askNewSfxFolder(target, parentId) {
        askSfxFolderName(target, '', function(name) {
            var created = campaignMgr.createSoundFolder(name, parentId);
            if (created) localStorage.setItem(SFX_FOLDER_KEY, created.id);
            return !!created;
        });
    }

    // Cambia un elemento de la barra por un campo de texto. Enter o clic fuera guardan
    // y Escape cancela. save(nombre) devuelve false si ya hay otra carpeta con ese nombre.
    function askSfxFolderName(target, initial, save) {
        closeSfxEditor();
        var input = document.createElement('input');
        input.type        = 'text';
        input.className   = 'tag-new-input';
        input.placeholder = 'Nombre de la carpeta...';
        input.maxLength   = 40;
        input.value       = initial;
        target.replaceWith(input);
        input.focus();
        input.select();

        input.addEventListener('keydown', function(e) {
            e.stopPropagation();
            if (e.key === 'Escape') input.value = initial;
            if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); input.blur(); }
        });
        input.addEventListener('blur', function() {
            var name = input.value.trim();
            if (name && name !== initial && !save(name)) showToast('Ya existe la carpeta «' + name + '»');
            renderSfxPanel();
        }, { once: true });
    }

    // ---------- Tablero ----------

    function renderSfxPanel() {
        renderSfxFolders();
        var folder  = getOpenSfxFolder();
        var effects = getSfxInFolder(folder);
        el.sfxGrid.innerHTML = '';

        if (effects.length === 0) {
            el.sfxGrid.innerHTML = '<div class="sfx-empty"><span class="empty-icon">💥</span>' +
                (folder
                    ? '<p>Carpeta vacía</p><p class="hint">Añade efectos aquí, o arrastra los de «Todos» hasta la pestaña de la carpeta</p>'
                    : '<p>Sin efectos todavía</p><p class="hint">Pulsa «Añadir efectos» o suelta aquí tus archivos de audio</p>') +
                '</div>';
        }

        effects.forEach(function(effect) {
            var pad = document.createElement('div');
            pad.className  = 'sfx-pad';
            pad.dataset.id = effect.id;
            pad.draggable  = true;
            pad.tabIndex   = 0;
            pad.setAttribute('role', 'button');
            pad.innerHTML =
                '<span class="sfx-pad-icon"></span>' +
                '<span class="sfx-pad-name"></span>' +
                '<span class="sfx-pad-loop" title="Suena en bucle">∞</span>' +
                '<button class="sfx-pad-check" title="Seleccionar (Ctrl+clic; Shift+clic para un rango)" aria-label="Seleccionar efecto"></button>' +
                '<button class="sfx-pad-edit" title="Editar efecto">⋯</button>';
            paintSfxPad(pad, effect);
            attachSfxPadListeners(pad, effect.id);
            el.sfxGrid.appendChild(pad);
        });

        // Lo que deja de verse deja de estar seleccionado: nunca se borra algo oculto
        var visible = new Set(effects.map(function(s) { return s.id; }));
        Array.from(selectedSfxIds).forEach(function(id) { if (!visible.has(id)) selectedSfxIds.delete(id); });
        updateSfxSelection();
        updateSfxPlaying();
    }

    // ---------- Selección múltiple ----------

    // El clic normal sigue lanzando el efecto; se selecciona con la casilla,
    // Ctrl/Cmd+clic (añadir/quitar) o Shift+clic (rango)
    function selectSfx(id, isRange) {
        var ids  = Array.from(el.sfxGrid.querySelectorAll('.sfx-pad')).map(function(p) { return p.dataset.id; });
        var from = ids.indexOf(lastSelectedSfxId);
        var to   = ids.indexOf(id);
        if (isRange && from !== -1) {
            selectedSfxIds = new Set(ids.slice(Math.min(from, to), Math.max(from, to) + 1));
        } else {
            if (!selectedSfxIds.delete(id)) selectedSfxIds.add(id);
            lastSelectedSfxId = id;
        }
        updateSfxSelection();
    }

    function clearSfxSelection() {
        selectedSfxIds.clear();
        lastSelectedSfxId = null;
        updateSfxSelection();
    }

    // Refresca el resaltado y la barra de acciones sin reconstruir el tablero
    function updateSfxSelection() {
        el.sfxGrid.querySelectorAll('.sfx-pad').forEach(function(pad) {
            var selected = selectedSfxIds.has(pad.dataset.id);
            pad.classList.toggle('selected', selected);
            pad.querySelector('.sfx-pad-check').setAttribute('aria-pressed', String(selected));
        });

        var bar   = el.sfxSelectionBar;
        var count = selectedSfxIds.size;
        bar.classList.toggle('hidden', count === 0);
        el.sfxPanel.classList.toggle('selecting', count > 0);
        bar.innerHTML = '';
        if (count === 0) return;

        bar.innerHTML =
            '<div class="selection-bar-inner">' +
            '<span class="selection-count">' + count + ' seleccionado' + (count !== 1 ? 's' : '') + '</span>' +
            '<select class="btn-sel sfx-sel-move" aria-label="Mover a una carpeta">' +
            '<option value="" disabled selected hidden>📁 Mover a…</option><option value="none">Sin carpeta</option></select>' +
            '<button class="btn-sel btn-sel-delete">🗑️ Eliminar</button>' +
            '<button class="btn-sel btn-sel-clear">✕ Quitar selección</button>' +
            '</div>';
        var move = bar.querySelector('.sfx-sel-move');
        addSfxFolderOptions(move, null, '');
        move.addEventListener('change', function() {
            moveSfx(Array.from(selectedSfxIds), move.value === 'none' ? null : move.value);
        });
        bar.querySelector('.btn-sel-delete').addEventListener('click', function() {
            deleteSfx(Array.from(selectedSfxIds));
        });
        bar.querySelector('.btn-sel-clear').addEventListener('click', clearSfxSelection);
    }

    // Añade a un <select> el árbol de carpetas («Clima / Lluvia»)
    function addSfxFolderOptions(select, parentId, prefix) {
        campaignMgr.getSoundSubfolders(parentId).forEach(function(f) {
            select.add(new Option(prefix + f.name, f.id));
            addSfxFolderOptions(select, f.id, prefix + f.name + ' / ');
        });
    }

    function moveSfx(ids, folderId) {
        campaignMgr.moveSoundEffects(ids, folderId);
        clearSfxSelection();
        renderSfxPanel();
    }

    // Vuelca los datos del efecto en su botón (textContent/title: no hace falta escapar)
    function paintSfxPad(pad, effect) {
        pad.title = effect.name;
        pad.classList.toggle('is-loop', effect.loop);
        pad.querySelector('.sfx-pad-icon').textContent = effect.icon;
        pad.querySelector('.sfx-pad-name').textContent = effect.name;
    }

    function getSfxPad(id) {
        return Array.from(el.sfxGrid.querySelectorAll('.sfx-pad'))
            .find(function(p) { return p.dataset.id === id; }) || null;
    }

    // Refresca solo el estado de reproducción, sin reconstruir el panel
    function updateSfxPlaying() {
        el.sfxGrid.querySelectorAll('.sfx-pad').forEach(function(pad) {
            pad.classList.toggle('playing', soundboard.isPlaying(pad.dataset.id));
        });
        // Avisar en cada carpeta de que algo suena dentro, aunque no esté abierta
        el.sfxFolders.querySelectorAll('.sfx-folder').forEach(function(tab) {
            var folder = campaignMgr.getSoundFolderById(tab.dataset.id);
            tab.classList.toggle('playing', !!folder && getSfxInFolder(folder).some(function(s) {
                return soundboard.isPlaying(s.id);
            }));
        });
        var count = soundboard.getPlayingCount();
        el.sfxCount.textContent = count;
        el.sfxCount.classList.toggle('hidden', count === 0);
        el.sfxStopAll.disabled = count === 0;
    }

    soundboard.onStateChange = function() {
        updateSfxPlaying();
        roomHost.publish();
    };
    soundboard.onError = function(effect) {
        showToast('No se pudo reproducir «' + effect.name + '»');
    };

    function triggerSfx(id) {
        var effect = campaignMgr.getSoundEffectById(id);
        if (effect) soundboard.trigger(effect);
    }

    function clearSfxDropMarks() {
        el.sfxGrid.querySelectorAll('.sfx-pad').forEach(function(p) {
            p.classList.remove('drag-before', 'drag-after');
        });
    }

    function attachSfxPadListeners(pad, id) {
        var isAfter = function(e) {
            var rect = pad.getBoundingClientRect();
            return e.clientX > rect.left + rect.width / 2;
        };

        pad.addEventListener('click', function(e) {
            if (e.target.closest('.sfx-pad-edit')) return;
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('.sfx-pad-check')) selectSfx(id, e.shiftKey);
            else triggerSfx(id);
        });
        pad.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && e.target === pad && !e.repeat) triggerSfx(id);
        });
        pad.querySelector('.sfx-pad-edit').addEventListener('click', function(e) {
            e.stopPropagation();
            var wasOpen = sfxEditor && sfxEditor.id === id;
            closeSfxEditor();
            if (!wasOpen) openSfxEditor(pad, id);
        });

        // Reordenar arrastrando. Si el botón está seleccionado, viaja toda la selección.
        pad.addEventListener('dragstart', function(e) {
            closeSfxEditor();
            draggedSfxIds = selectedSfxIds.has(id) ? Array.from(selectedSfxIds) : [id];
            e.dataTransfer.setData('application/bardic-sfx', id);
            e.dataTransfer.effectAllowed = 'move';
            draggedSfxIds.forEach(function(d) { getSfxPad(d).classList.add('dragging'); });
        });
        pad.addEventListener('dragend', function() {
            draggedSfxIds = [];
            el.sfxGrid.querySelectorAll('.dragging').forEach(function(p) { p.classList.remove('dragging'); });
            clearSfxDropMarks();
        });
        pad.addEventListener('dragover', function(e) {
            if (draggedSfxIds.length === 0 || draggedSfxIds.includes(id)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            pad.classList.toggle('drag-before', !isAfter(e));
            pad.classList.toggle('drag-after', isAfter(e));
        });
        pad.addEventListener('dragleave', function() {
            pad.classList.remove('drag-before', 'drag-after');
        });
        pad.addEventListener('drop', function(e) {
            if (draggedSfxIds.length === 0 || draggedSfxIds.includes(id)) return;
            e.preventDefault();
            campaignMgr.reorderSoundEffects(draggedSfxIds, id, isAfter(e));
            draggedSfxIds = [];
            renderSfxPanel();
        });
    }

    function closeSfxEditor() {
        if (sfxEditor) sfxEditor.close();
    }

    function openSfxEditor(pad, id) {
        var effect = campaignMgr.getSoundEffectById(id);
        if (!effect) return;

        var pop = document.createElement('div');
        pop.className = 'sfx-editor';
        pop.setAttribute('role', 'dialog');
        pop.setAttribute('aria-label', 'Editar efecto');
        pop.innerHTML =
            '<label class="sfx-field">Nombre<input type="text" class="sfx-name" maxlength="40"></label>' +
            '<div class="sfx-field">Icono<div class="sfx-icons">' +
            SFX_ICONS.map(function(i) {
                return '<button type="button" class="sfx-icon-option" data-icon="' + i + '">' + i + '</button>';
            }).join('') + '</div>' +
            '<input type="text" class="sfx-icon-custom" maxlength="16" placeholder="…o escribe tu emoji" aria-label="Icono personalizado"></div>' +
            '<label class="sfx-field">Carpeta<select class="sfx-folder-select select-fantasy"><option value="">Sin carpeta</option></select></label>' +
            '<label class="sfx-field">Volumen<input type="range" class="sfx-volume preview-volume" min="0" max="100"></label>' +
            '<label class="sfx-check"><input type="checkbox" class="sfx-loop"> Repetir en bucle (ambiente)</label>' +
            '<button type="button" class="sfx-delete">🗑️ Borrar efecto</button>';

        var nameInput   = pop.querySelector('.sfx-name');
        var customInput = pop.querySelector('.sfx-icon-custom');
        var volInput    = pop.querySelector('.sfx-volume');
        var loopInput   = pop.querySelector('.sfx-loop');
        var folderInput = pop.querySelector('.sfx-folder-select');
        var icon        = effect.icon;

        addSfxFolderOptions(folderInput, null, '');
        folderInput.value = effect.folderId || '';

        nameInput.value   = effect.name;
        volInput.value    = Math.round(effect.volume * 100);
        loopInput.checked = effect.loop;
        customInput.value = SFX_ICONS.indexOf(icon) === -1 ? icon : '';

        var markIcon = function() {
            pop.querySelectorAll('.sfx-icon-option').forEach(function(b) {
                b.classList.toggle('active', b.dataset.icon === icon);
            });
        };
        markIcon();

        // Lo que hay ahora mismo en el formulario
        var draft = function() {
            return Object.assign({}, effect, {
                name:   nameInput.value.trim() || effect.name,
                icon:   icon,
                volume: volInput.value / 100,
                loop:   loopInput.checked,
                folderId: folderInput.value || null
            });
        };
        // En vivo: se ve y se oye al momento, sin guardar
        var preview = function() {
            var d = draft();
            var current = getSfxPad(id);
            if (current) paintSfxPad(current, d);
            soundboard.updateEffect(d);
            roomHost.publish();
        };
        var commit = function() {
            var d = draft();
            campaignMgr.updateSoundEffect(id, { name: d.name, icon: d.icon, volume: d.volume, loop: d.loop, folderId: d.folderId });
        };

        pop.addEventListener('input', function(e) {
            if (e.target === customInput) {
                icon = customInput.value.trim() || '🔔';
                markIcon();
            }
            preview();
        });
        pop.addEventListener('change', commit);
        folderInput.addEventListener('change', function() {
            closeSfxEditor();    // guarda; el botón puede dejar de verse en la carpeta abierta
            renderSfxPanel();
        });
        pop.querySelectorAll('.sfx-icon-option').forEach(function(b) {
            b.addEventListener('click', function() {
                icon = b.dataset.icon;
                customInput.value = '';
                markIcon();
                preview();
                commit();
            });
        });
        pop.addEventListener('keydown', function(e) {
            // Que los atajos globales no actúen mientras se edita
            e.stopPropagation();
            if (e.key === 'Escape' || (e.key === 'Enter' && e.target.tagName === 'INPUT')) {
                e.preventDefault();
                closeSfxEditor();
                var current = getSfxPad(id);
                if (current) current.focus();
            }
        });
        pop.querySelector('.sfx-delete').addEventListener('click', function() { deleteSfx([id]); });

        var onOutside = function(e) {
            if (pop.contains(e.target) || e.target.closest('.sfx-pad-edit')) return;
            closeSfxEditor();
        };

        sfxEditor = {
            id: id,
            close: function() {
                sfxEditor = null;
                document.removeEventListener('pointerdown', onOutside);
                commit();
                pop.remove();
            }
        };

        document.body.appendChild(pop);
        document.addEventListener('pointerdown', onOutside);

        // Bajo el botón, sin salirse de la ventana
        var rect = pad.getBoundingClientRect();
        var pr   = pop.getBoundingClientRect();
        var top  = rect.bottom + 4;
        if (top + pr.height > window.innerHeight - 8) top = rect.top - pr.height - 4;
        pop.style.top  = Math.max(8, Math.min(top, window.innerHeight - pr.height - 8)) + 'px';
        pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - pr.width - 8)) + 'px';
        nameInput.focus();
    }

    // Borra uno o varios efectos. Los que fallen en el servidor se quedan en el tablero.
    async function deleteSfx(ids) {
        var effects = ids.map(function(id) { return campaignMgr.getSoundEffectById(id); }).filter(Boolean);
        if (effects.length === 0) return;
        var what = effects.length === 1 ? 'el efecto «' + effects[0].name + '»' : effects.length + ' efectos';
        if (!confirm('¿Borrar ' + what + '?')) return;

        clearSfxSelection();
        var failed  = [];
        var deleted = [];
        await Promise.all(effects.map(async function(effect) {
            soundboard.stop(effect.id, true);
            // El audio de los efectos de ejemplo es de todos: solo se quita del tablero
            if (effect.exampleId) { deleted.push(effect.id); return; }
            try {
                var r = await fetch('/api/upload?type=sfx&file=' + encodeURIComponent(effect.fileName), {
                    method:  'DELETE',
                    headers: { 'Authorization': 'Bearer ' + userMgr.getToken() }
                });
                if (!r.ok) throw new Error('HTTP ' + r.status);
                deleted.push(effect.id);
            } catch (e) {
                console.error('No se pudo borrar el efecto:', e);
                failed.push(effect);
            }
        }));

        if (deleted.length > 0) {
            closeSfxEditor();
            campaignMgr.removeSoundEffects(deleted);
            deleted.forEach(function(id) { soundboard.stop(id, true); });   // por si se relanzó mientras se borraba
            renderSfxPanel();
        }
        if (failed.length > 0) {
            showToast('No se pudo borrar ' + (failed.length === 1 ? '«' + failed[0].name + '»' : failed.length + ' efectos'));
        }
    }

    // Sube efectos a la carpeta abierta. Con byFolder (carpeta elegida del ordenador)
    // reproduce en el tablero su mismo árbol de carpetas, desde el nivel superior.
    async function uploadSfxFiles(fileList, byFolder) {
        if (sfxUploading) { showToast('Espera a que termine la subida actual'); return; }
        var files = filterAudioFiles(fileList);
        if (files.length === 0) { showToast('Ningún archivo de audio válido'); return; }

        // El navegador no entrega los archivos de una carpeta en orden
        if (byFolder) files.sort(function(a, b) {
            return a.webkitRelativePath.localeCompare(b.webkitRelativePath, 'es', { numeric: true });
        });

        var open     = getOpenSfxFolder();
        var openId   = open ? open.id : null;
        var groups   = new Map();   // ruta de la carpeta en el ordenador → archivos
        files.forEach(function(f) {
            var dir = byFolder ? f.webkitRelativePath.split('/').slice(0, -1).join('/') : '';
            if (!groups.has(dir)) groups.set(dir, []);
            groups.get(dir).push(f);
        });

        sfxUploading = true;
        el.sfxAdd.disabled = el.sfxAddFolder.disabled = true;
        var label  = el.sfxAdd.querySelector('.btn-text');
        var sent   = 0;
        var done   = 0;
        for (var [dir, group] of groups) {
            var uploaded = await sendAudioFiles(group, '/api/upload?type=sfx', function() {
                label.textContent = 'Subiendo ' + (++sent) + ' de ' + files.length + '…';
            });
            if (dir) campaignMgr.addSoundEffectsToPath(uploaded, dir.split('/'));
            else     campaignMgr.addSoundEffects(uploaded, openId);
            done += uploaded.length;
        }
        label.textContent = 'Añadir efectos';
        el.sfxAdd.disabled = el.sfxAddFolder.disabled = false;
        sfxUploading = false;

        // Abrir la carpeta recién subida (todas las rutas empiezan por la elegida)
        var rootName = Array.from(groups.keys())[0].split('/')[0].toLowerCase();
        var root = byFolder && done > 0 && campaignMgr.getSoundSubfolders(null)
            .find(function(f) { return f.name.toLowerCase() === rootName; });
        if (root) openSfxFolder(root.id);
        else { closeSfxEditor(); renderSfxPanel(); }

        if (done < files.length) {
            showToast(done + ' de ' + files.length + ' efectos subidos (algunos fallaron)');
        }
    }

    el.btnSfx.addEventListener('click', function() { setSfxPanelOpen(!isSfxPanelOpen()); });
    el.sfxClose.addEventListener('click', function() { setSfxPanelOpen(false); });
    el.sfxStopAll.addEventListener('click', function() { soundboard.stopAll(); });
    el.sfxGrid.addEventListener('scroll', closeSfxEditor);
    // Clic en el hueco entre botones → deseleccionar
    el.sfxGrid.addEventListener('click', function(e) { if (e.target === el.sfxGrid) clearSfxSelection(); });
    window.addEventListener('resize', closeSfxEditor);

    el.sfxVolume.value = Math.round(soundboard.getMasterVolume() * 100);
    el.sfxVolume.addEventListener('input', function(e) { soundboard.setMasterVolume(e.target.value / 100); });
    // Soltar el foco: los atajos de teclado se ignoran con un input enfocado
    el.sfxVolume.addEventListener('pointerup', function() { el.sfxVolume.blur(); });

    el.sfxAdd.addEventListener('click', function() { el.sfxFilesInput.click(); });
    el.sfxFilesInput.addEventListener('change', function(e) {
        if (e.target.files.length > 0) uploadSfxFiles(Array.from(e.target.files));
        e.target.value = '';
    });

    el.sfxAddFolder.addEventListener('click', function() { el.sfxFolderInput.click(); });
    el.sfxFolderInput.addEventListener('change', function(e) {
        if (e.target.files.length > 0) uploadSfxFiles(Array.from(e.target.files), true);
        e.target.value = '';
    });

    // Soltar archivos del ordenador sobre el panel
    el.sfxPanel.addEventListener('dragover', function(e) {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        el.sfxPanel.classList.add('drop-files');
    });
    el.sfxPanel.addEventListener('dragleave', function(e) {
        if (!el.sfxPanel.contains(e.relatedTarget)) el.sfxPanel.classList.remove('drop-files');
    });
    el.sfxPanel.addEventListener('drop', function(e) {
        el.sfxPanel.classList.remove('drop-files');
        if (e.dataTransfer.files.length === 0) return;
        e.preventDefault();
        uploadSfxFiles(e.dataTransfer.files);
    });

    // ============================================
    // NUEVA PLAYLIST
    // ============================================

    el.btnNewCampaign.addEventListener('click', function() {
        setSfxPanelOpen(false);
        var c = campaignMgr.createCampaign('Nueva Playlist');
        campaignMgr.setActiveCampaign(c.id);
        // Se conserva la cola actual al crear una nueva playlist.
        selectedPaths.clear();
        lastClickedPath = null;
        renderCampaignsSidebar();
        renderLibrary();
        renderQueue();
        // Entrar inmediatamente en modo rename para que el usuario escriba el nombre
        startRename(c.id);
    });

    // ============================================
    // SALA: que otros escuchen en directo
    // ============================================

    // URL con la que los oyentes pueden pedir el audio, o null si solo está en este navegador
    function roomSrc(track) {
        var src = track && !(track.file instanceof File) && (track.src || track.path);
        return src ? new URL(src, window.location.href).pathname : null;
    }

    roomHost.getState = function() {
        var track = player.currentTrack;
        var src   = roomSrc(track);
        return {
            music: src ? {
                src:      src,
                name:     track.displayName || track.name,
                position: player.getCurrentTime(),
                playing:  player.isPlaying,
                loop:     player.isLooping
            } : null,
            voices: soundboard.getVoices()
        };
    };

    function renderRoom() {
        var open  = roomHost.isOpen;
        var names = roomHost.listeners;
        el.btnRoom.classList.toggle('active', open);
        el.roomCount.classList.toggle('hidden', !open);
        el.roomCount.textContent  = names.length;
        el.roomState.classList.toggle('open', open && roomHost.connected);
        el.roomState.textContent  = !open ? 'Cerrada' : roomHost.connected ? '● Abierta' : 'Sin conexión, reintentando...';
        el.roomToggle.textContent = open ? 'Cerrar sala' : 'Abrir sala';
        el.roomLink.value         = roomHost.code ? window.location.origin + '/sala/' + roomHost.code : '';
        el.roomCopy.disabled      = !roomHost.code;
        el.roomListeners.innerHTML = names.map(function(n) { return '<li>' + escapeHtml(n) + '</li>'; }).join('') ||
            '<li class="empty">' + (open ? 'Todavía no hay nadie' : 'Abre la sala para ver quién escucha') + '</li>';
    }

    roomHost.onChange = renderRoom;
    roomHost.onLost   = function(message) { showToast(message); };

    function closeRoomModal() {
        el.roomModal.classList.add('hidden');
    }

    el.btnRoom.addEventListener('click', function() {
        renderRoom();
        el.roomModal.classList.remove('hidden');
        roomHost.load().catch(function(e) {
            console.error('Error al consultar la sala:', e);
            showToast('No se pudo consultar tu sala');
        });
    });
    el.roomClose.addEventListener('click', closeRoomModal);
    el.roomModal.addEventListener('click', function(e) { if (e.target === el.roomModal) closeRoomModal(); });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeRoomModal();
    });

    el.roomToggle.addEventListener('click', async function() {
        el.roomToggle.disabled = true;
        try {
            if (roomHost.isOpen) await roomHost.close();
            else await roomHost.open();
        } catch (e) {
            console.error('Error con la sala:', e);
            showToast('El servidor no responde: la sala puede tardar un par de minutos en cerrarse');
        } finally {
            el.roomToggle.disabled = false;
        }
    });

    el.roomCopy.addEventListener('click', async function() {
        var copied;
        try {
            await navigator.clipboard.writeText(el.roomLink.value);
            copied = true;
        } catch (e) {
            // Sin HTTPS el navegador no ofrece navigator.clipboard
            el.roomLink.select();
            copied = document.execCommand('copy');
        }
        showToast(copied ? 'Enlace copiado' : 'Copia el enlace con Ctrl + C');
    });

    el.roomRenew.addEventListener('click', async function() {
        if (!confirm('¿Generar un enlace nuevo? El actual dejará de funcionar y quienes estén escuchando saldrán de la sala.')) return;
        try {
            await roomHost.renewCode();
            showToast('Enlace nuevo listo');
        } catch (e) {
            console.error('Error al renovar el enlace:', e);
            showToast('No se pudo generar el enlace');
        }
    });

    window.addEventListener('pagehide', function() { roomHost.leave(); });
    window.addEventListener('pageshow', function() { roomHost.publish(); });   // vuelta con el botón Atrás

    // ============================================
    // CONTENIDO DE EJEMPLO
    // ============================================

    // El admin publica lo que tiene en su cuenta; el resto añade una copia a la suya
    function renderExampleButton() {
        el.btnExample.classList.toggle('hidden', !campaignMgr.isAdmin && !campaignMgr.hasExample);
        el.btnExample.textContent = campaignMgr.isAdmin ? '📜 Publicar ejemplo' : '🎁 Añadir playlists y efectos de ejemplo';
        el.btnExample.title = campaignMgr.isAdmin
            ? 'Ofrecer a todos los usuarios una copia de tus playlists y efectos'
            : 'Añadir a tu cuenta las playlists y efectos de ejemplo que te falten, y actualizar las canciones de las que ya tienes';
    }

    async function requestExample(method) {
        var res = await fetch('/api/example', {
            method:  method,
            headers: { 'Authorization': 'Bearer ' + userMgr.getToken() }
        });
        var data = await res.json();
        if (!res.ok) throw new Error(data.error || 'HTTP ' + res.status);
        return data;
    }

    function countText(n, singular, plural) {
        return n + ' ' + (n === 1 ? singular : plural);
    }

    async function publishExample() {
        var what = countText(campaignMgr.getCampaigns().length, 'playlist', 'playlists') + ' y ' +
            countText(campaignMgr.getSoundEffects().length, 'efecto', 'efectos');
        if (!confirm('¿Publicar como ejemplo todo lo que hay en tu cuenta (' + what + ')? ' +
            'Sustituye al ejemplo anterior y estará disponible para todos los usuarios.')) return;

        await campaignMgr.save();   // el servidor publica lo último guardado
        var r = await requestExample('POST');
        showToast('Ejemplo publicado: ' + countText(r.campaigns, 'playlist', 'playlists') + ', ' +
            countText(r.tracks, 'canción', 'canciones') + ' y ' + countText(r.soundEffects, 'efecto', 'efectos') +
            (r.skipped > 0 ? '. Omitidos por no encontrar el audio: ' + r.skipped : ''));
    }

    async function addExample() {
        var added = campaignMgr.addExample(await requestExample('GET'));
        renderCampaignsSidebar();
        renderLibrary();
        closeSfxEditor();
        renderSfxPanel();
        var parts = [];
        if (added.campaigns + added.soundEffects > 0) {
            parts.push('Añadido: ' + countText(added.campaigns, 'playlist', 'playlists') + ' y ' +
                countText(added.soundEffects, 'efecto', 'efectos'));
        }
        if (added.updated > 0) parts.push('Actualizado: ' + countText(added.updated, 'playlist', 'playlists'));
        showToast(parts.join('. ') || 'Ya tienes todo el contenido de ejemplo');
    }

    el.btnExample.addEventListener('click', async function() {
        el.btnExample.disabled = true;
        try {
            if (campaignMgr.isAdmin) await publishExample();
            else await addExample();
        } catch (e) {
            console.error('Error con el contenido de ejemplo:', e);
            showToast(campaignMgr.isAdmin ? 'No se pudo publicar el ejemplo' : 'No se pudo añadir el ejemplo');
        } finally {
            el.btnExample.disabled = false;
        }
    });

    el.searchInput.addEventListener('input', renderLibrary);

    // ============================================
    // CONTROLES DE REPRODUCCIÓN
    // ============================================

    el.btnPlay.addEventListener('click', function() {
        if (!player.audio.src && playlist.getCount() > 0) playlist.playTrack(0);
        else player.togglePlay();
    });

    el.btnPrev.addEventListener('click', function() {
        if (player.getCurrentTime() > 3) player.seek(0);
        else playlist.previous();
    });

    el.btnNext.addEventListener('click', function() { playlist.next(); });

    el.btnShuffle.addEventListener('click', function() {
        var newMode = playlist.getMode() === 'shuffle' ? 'sequential' : 'shuffle';
        playlist.setMode(newMode);
    });

    el.btnLoop.addEventListener('click', function() {
        var isLooping = player.toggleLoop();
        el.btnLoop.classList.toggle('active', isLooping);
        roomHost.publish();
    });

    el.playbackMode.addEventListener('change', function(e) { playlist.setMode(e.target.value); });

    // ============================================
    // BARRA DE PROGRESO
    // ============================================

    var isDraggingProgress = false;

    function updateProgressFromEvent(e) {
        var rect = el.progressBar.getBoundingClientRect();
        var pct  = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        player.seekToPercent(pct);
    }

    el.progressBar.addEventListener('mousedown', function(e) {
        isDraggingProgress = true;
        player.isSeeking   = true;
        el.progressBar.classList.add('dragging');
        updateProgressFromEvent(e);
    });
    document.addEventListener('mousemove', function(e) { if (isDraggingProgress) updateProgressFromEvent(e); });
    document.addEventListener('mouseup', function() {
        if (isDraggingProgress) {
            isDraggingProgress = false;
            player.isSeeking   = false;
            el.progressBar.classList.remove('dragging');
        }
    });

    // ============================================
    // VOLUMEN
    // ============================================

    el.volumeSlider.addEventListener('input', function(e) {
        var vol = e.target.value / 100;
        player.setVolume(vol);
        updateVolumeIcon(vol);
    });

    el.btnMute.addEventListener('click', function() {
        var muted = player.toggleMute();
        updateVolumeIcon(muted ? 0 : player.getVolume());
    });

    function updateVolumeIcon(vol) {
        if (vol === 0 || player.isMuted) el.btnMute.textContent = '🔇';
        else if (vol < 0.3)              el.btnMute.textContent = '🔈';
        else if (vol < 0.7)              el.btnMute.textContent = '🔉';
        else                             el.btnMute.textContent = '🔊';
    }

    // ============================================
    // DRAG & DROP: BIBLIOTECA → COLA
    // ============================================

    el.queueBar.addEventListener('dragover', function(e) {
        e.preventDefault();
        if (e.dataTransfer.types.includes('application/bardic-track')) {
            el.queueBar.classList.add('drag-over');
        }
    });

    el.queueBar.addEventListener('dragleave', function(e) {
        if (!el.queueBar.contains(e.relatedTarget)) el.queueBar.classList.remove('drag-over');
    });

    el.queueBar.addEventListener('drop', function(e) {
        e.preventDefault();
        el.queueBar.classList.remove('drag-over');
        var path = e.dataTransfer.getData('application/bardic-track');
        if (path) addTrackToQueue(path);
    });

    el.btnClearQueue.addEventListener('click', function() {
        playlist.clear();
        if (fileExplorer) fileExplorer.render();
    });

    // Clic fuera de una canción → deseleccionar (salvo en la barra de acciones o el selector de tags)
    document.addEventListener('click', function(e) {
        if (selectedPaths.size === 0) return;
        if (e.target.closest('.song-row') ||
            e.target.closest('#selection-bar') ||
            e.target.closest('.tag-picker')) return;
        clearSelection();
    });

    // ============================================
    // ATAJOS DE TECLADO
    // ============================================

    document.addEventListener('keydown', function(e) {
        var tag      = e.target.tagName;
        var editable = e.target.contentEditable === 'true';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || editable) return;

        // Con la preescucha sonando, los atajos la controlan a ella: si no, el
        // Espacio reanudaría el reproductor principal encima de la preescucha.
        if (previewPath) {
            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    el.previewPlay.click();
                    return;
                case 'ArrowLeft':
                    e.preventDefault();
                    previewAudio.currentTime = Math.max(0, previewAudio.currentTime - 5);
                    return;
                case 'ArrowRight':
                    e.preventDefault();
                    if (!isNaN(previewAudio.duration)) {
                        previewAudio.currentTime = Math.min(previewAudio.duration, previewAudio.currentTime + 5);
                    }
                    return;
                case 'ArrowUp':
                case 'ArrowDown': {
                    e.preventDefault();
                    var step = e.code === 'ArrowUp' ? 0.1 : -0.1;
                    var pv   = Math.max(0, Math.min(1, previewAudio.volume + step));
                    previewAudio.volume    = pv;
                    el.previewVolume.value = pv * 100;
                    localStorage.setItem('bardicTunes_previewVolume', pv.toString());
                    return;
                }
                case 'KeyN':
                case 'KeyP':
                    // Cambiar de pista arrancaría el reproductor principal encima
                    e.preventDefault();
                    return;
            }
        }

        switch (e.code) {
            case 'Space':
                e.preventDefault();
                if (!player.audio.src && playlist.getCount() > 0) playlist.playTrack(0);
                else player.togglePlay();
                break;
            case 'ArrowLeft':  e.preventDefault(); player.skip(-5); break;
            case 'ArrowRight': e.preventDefault(); player.skip(5);  break;
            case 'ArrowUp': {
                e.preventDefault();
                var vUp = Math.min(1, player.getVolume() + 0.1);
                player.setVolume(vUp); el.volumeSlider.value = vUp * 100; updateVolumeIcon(vUp);
                break;
            }
            case 'ArrowDown': {
                e.preventDefault();
                var vDn = Math.max(0, player.getVolume() - 0.1);
                player.setVolume(vDn); el.volumeSlider.value = vDn * 100; updateVolumeIcon(vDn);
                break;
            }
            case 'KeyM': {
                e.preventDefault();
                var muted = player.toggleMute();
                updateVolumeIcon(muted ? 0 : player.getVolume());
                break;
            }
            case 'Escape':
                if (selectedSfxIds.size > 0) clearSfxSelection();
                break;
            case 'KeyE':
                if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
                if (!el.modal.classList.contains('hidden') || !el.roomModal.classList.contains('hidden')) return;
                e.preventDefault();
                setSfxPanelOpen(!isSfxPanelOpen());
                break;
            case 'KeyN': e.preventDefault(); playlist.next(); break;
            case 'KeyP':
                e.preventDefault();
                if (player.getCurrentTime() > 3) player.seek(0);
                else playlist.previous();
                break;
        }
    });

    // ============================================
    // UTILIDADES
    // ============================================

    function escapeHtml(text) {
        if (!text) return '';
        var d = document.createElement('div');
        d.textContent = text;
        return d.innerHTML.replace(/"/g, '&quot;');   // también se usa dentro de atributos
    }

    // Aviso breve en la esquina inferior derecha, se desvanece solo
    function showToast(text) {
        var toast = document.createElement('div');
        toast.className   = 'toast';
        toast.textContent = text;   // textContent: no hace falta escapar
        document.body.appendChild(toast);
        // Forzar reflow para que la transición de entrada se dispare
        void toast.offsetWidth;
        toast.classList.add('visible');
        setTimeout(function() {
            toast.classList.remove('visible');
            setTimeout(function() { toast.remove(); }, 300);
        }, 2500);
    }

    // ============================================
    // AUTH: Pantalla de login
    // ============================================

    function showLoginScreen() {
        document.getElementById('login-screen').classList.remove('hidden');
        document.querySelector('.app-wrapper').classList.add('hidden');
    }

    function hideLoginScreen() {
        document.getElementById('login-screen').classList.add('hidden');
        document.querySelector('.app-wrapper').classList.remove('hidden');
    }

    function showLoginError(msg) {
        var errEl = document.getElementById('login-error');
        errEl.textContent = msg;
        errEl.classList.remove('hidden');
    }

    function hideLoginError() {
        document.getElementById('login-error').classList.add('hidden');
    }

    function initLoginScreen() {
        var loginSection    = document.getElementById('login-form-section');
        var registerSection = document.getElementById('register-form-section');

        // Toggle entre login y registro
        document.getElementById('show-register').addEventListener('click', function() {
            loginSection.classList.add('hidden');
            registerSection.classList.remove('hidden');
            hideLoginError();
        });
        document.getElementById('show-login').addEventListener('click', function() {
            registerSection.classList.add('hidden');
            loginSection.classList.remove('hidden');
            hideLoginError();
        });

        // Login
        var btnLogin = document.getElementById('btn-login');
        btnLogin.addEventListener('click', async function() {
            var username = document.getElementById('login-username').value.trim();
            var password = document.getElementById('login-password').value;
            if (!username || !password) return showLoginError('Introduce tu nombre y contraseña.');
            hideLoginError();
            btnLogin.disabled = true;
            btnLogin.textContent = 'Entrando...';
            try {
                await userMgr.login(username, password);
                campaignMgr.setToken(userMgr.getToken());
                await campaignMgr.load();
                hideLoginScreen();
                startApp();
            } catch (err) {
                showLoginError(err.message || 'Error al iniciar sesión.');
            } finally {
                btnLogin.disabled = false;
                btnLogin.textContent = 'Entrar al Reino';
            }
        });
        ['login-username', 'login-password'].forEach(function(id) {
            document.getElementById(id).addEventListener('keydown', function(e) {
                if (e.key === 'Enter') document.getElementById('btn-login').click();
            });
        });

        // Registro
        var btnRegister = document.getElementById('btn-register');
        btnRegister.addEventListener('click', async function() {
            var username  = document.getElementById('reg-username').value.trim();
            var password  = document.getElementById('reg-password').value;
            var password2 = document.getElementById('reg-password2').value;
            if (!username || !password) return showLoginError('Rellena todos los campos.');
            if (password !== password2)  return showLoginError('Las contraseñas no coinciden.');
            hideLoginError();
            btnRegister.disabled = true;
            btnRegister.textContent = 'Creando...';
            try {
                await userMgr.register(username, password);
                campaignMgr.setToken(userMgr.getToken());
                await campaignMgr.load();
                // Una cuenta nueva empieza con el contenido de ejemplo. Si falla, queda el botón.
                if (campaignMgr.hasExample && !campaignMgr.isAdmin) {
                    try { campaignMgr.addExample(await requestExample('GET')); }
                    catch (e) { console.error('No se pudo añadir el contenido de ejemplo:', e); }
                }
                hideLoginScreen();
                startApp();
            } catch (err) {
                showLoginError(err.message || 'Error al registrarse.');
            } finally {
                btnRegister.disabled = false;
                btnRegister.textContent = 'Crear Personaje';
            }
        });
        ['reg-username', 'reg-password', 'reg-password2'].forEach(function(id) {
            document.getElementById(id).addEventListener('keydown', function(e) {
                if (e.key === 'Enter') document.getElementById('btn-register').click();
            });
        });
    }

    function startApp() {
        // Mostrar nombre del usuario en el header
        var usernameDisplay = document.getElementById('current-username');
        if (usernameDisplay) usernameDisplay.textContent = userMgr.getUsername();

        // Distintivo de las cuentas de administrador
        document.getElementById('admin-badge').classList.toggle('hidden', !campaignMgr.isAdmin);
        document.querySelector('.app-header').classList.toggle('is-admin', campaignMgr.isAdmin);

        // Restaurar preferencias de reproducción
        var savedVol = localStorage.getItem('bardicTunes_volume');
        if (savedVol) { el.volumeSlider.value = parseFloat(savedVol) * 100; updateVolumeIcon(parseFloat(savedVol)); }

        var savedMode = localStorage.getItem('bardicTunes_playbackMode');
        if (savedMode) { el.playbackMode.value = savedMode; playlist.setMode(savedMode); }

        var savedLoop = localStorage.getItem('bardicTunes_loop');
        if (savedLoop === 'true') el.btnLoop.classList.add('active');

        initFileExplorer();
        renderExampleButton();
        renderCampaignsSidebar();
        renderLibrary();
        renderQueue();
        renderSfxPanel();
        setSfxPanelOpen(localStorage.getItem(SFX_PANEL_KEY) === 'true');
        roomHost.setToken(userMgr.getToken());
        renderRoom();
        roomHost.resume();

        console.log('%c🎶 Bardic Tunes v2 — Reproductor de Música para Rol', 'font-size:16px;font-weight:bold;color:#c9a227;');
        console.log('%cQue la música acompañe tus aventuras!', 'font-size:13px;font-style:italic;color:#a8a5a0;');

        // Lanzar el tutorial automáticamente la primera vez que entra este usuario.
        // El estado se guarda por usuario en el servidor (no en localStorage),
        // para que cada cuenta nueva lo vea una vez en cualquier navegador.
        if (!campaignMgr.tutorialSeen) {
            setTimeout(startTutorial, 700);
        }
    }

    // Botón de logout
    var btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', async function() {
            if (!confirm('¿Cerrar sesión de ' + userMgr.getUsername() + '?')) return;
            try { await roomHost.close(); } catch (e) { /* el servidor la cerrará solo */ }
            userMgr.logout();
        });
    }

    // Al cerrar/terminar el tutorial, recordarlo en el perfil del usuario (servidor)
    tutorial.onEnd = function() { campaignMgr.markTutorialSeen(); };

    // El recorrido señala elementos de la biblioteca: tiene que estar a la vista
    function startTutorial() {
        setSfxPanelOpen(false);
        tutorial.start(true);
    }

    // Botón de tutorial: reabre el recorrido guiado desde el principio
    var btnTutorial = document.getElementById('btn-tutorial');
    if (btnTutorial) {
        btnTutorial.addEventListener('click', startTutorial);
    }

    // ============================================
    // ARRANQUE
    // ============================================

    initLoginScreen();

    if (userMgr.isLoggedIn()) {
        campaignMgr.setToken(userMgr.getToken());
        campaignMgr.load()
            .then(function() { hideLoginScreen(); startApp(); })
            .catch(function() {
                // Token expirado o inválido: borrar sesión y pedir login de nuevo
                sessionStorage.removeItem(RoomHost.OPEN_KEY);   // puede entrar otra persona
                userMgr.logout();
            });
    } else {
        showLoginScreen();
    }

});
