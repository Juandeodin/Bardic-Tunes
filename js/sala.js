/**
 * Sala.js - Página del oyente (sala.html)
 * Pide código y nombre, y conecta RoomListener con la interfaz.
 */
document.addEventListener('DOMContentLoaded', () => {
    const NAME_KEY = 'bardicTunes_roomName';
    const VOLUMES  = [
        { id: 'room-music-volume', key: 'bardicTunes_roomMusicVolume', apply: (v) => listener.setMusicVolume(v) },
        { id: 'room-sfx-volume',   key: 'bardicTunes_roomSfxVolume',   apply: (v) => listener.setSfxVolume(v) }
    ];

    const listener = new RoomListener();
    const byId     = (id) => document.getElementById(id);
    const urlCode  = window.location.pathname.split('/')[2] || '';
    let   lastInfo = null;

    // ============================================
    // ENTRAR Y SALIR
    // ============================================

    byId('join-code').value = urlCode;
    byId('join-code').classList.toggle('hidden', !!urlCode);
    byId('join-name').value = localStorage.getItem(NAME_KEY) || '';

    function showError(text) {
        byId('join-error').textContent = text;
        byId('join-error').classList.toggle('hidden', !text);
    }

    /** Comprueba el código → { host, open, full }. Lanza un Error con un mensaje para el usuario. */
    async function checkRoom(code) {
        let res;
        try { res = await fetch('/api/rooms/' + encodeURIComponent(code)); }
        catch { throw new Error('No se pudo conectar. Inténtalo de nuevo.'); }
        if (res.status === 404) throw new Error('Esa sala no existe. Pide el enlace actual a quien dirige.');
        if (!res.ok) throw new Error('No se pudo conectar. Inténtalo de nuevo.');
        return res.json();
    }

    function showJoinForm(error) {
        byId('room-view').classList.add('hidden');
        byId('join-form').classList.remove('hidden');
        showError(error || '');
    }

    byId('join-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = byId('join-code').value.trim().toUpperCase();
        const name = byId('join-name').value.trim();
        if (!code) return showError('Escribe el código de la sala.');
        if (!name) return showError('Escribe tu nombre.');
        showError('');
        listener.unlock();   // antes de cualquier espera: tiene que ocurrir dentro del clic

        byId('btn-join').disabled = true;
        try {
            const room = await checkRoom(code);
            if (room.full) throw new Error('La sala está llena.');
            localStorage.setItem(NAME_KEY, name);
            window.history.replaceState(null, '', '/sala/' + code);
            byId('room-host').textContent = room.host;
            byId('join-form').classList.add('hidden');
            byId('room-view').classList.remove('hidden');
            showStatus('', 'Conectando...');
            listener.connect(code, name);
        } catch (err) {
            // Si el enlace no vale, que pueda escribir otro código
            byId('join-code').classList.remove('hidden');
            showError(err.message);
        } finally {
            byId('btn-join').disabled = false;
        }
    });

    byId('btn-leave').addEventListener('click', () => {
        listener.disconnect();
        listener.silence();
        showJoinForm();
    });

    // Con enlace, avisar ya de si vale y de quién es
    if (urlCode) {
        checkRoom(urlCode).then(room => {
            byId('join-subtitle').textContent = 'Únete a la sala de ' + room.host;
        }).catch(err => {
            byId('join-code').classList.remove('hidden');
            showError(err.message);
        });
    }

    // ============================================
    // ESCUCHAR
    // ============================================

    function showStatus(title, status) {
        byId('room-title').textContent  = title;
        byId('room-status').textContent = status;
    }

    function renderInfo() {
        if (!lastInfo) return;
        const { host, open, title, playing } = lastInfo;
        byId('room-host').textContent = host;
        if (!open)      showStatus('', 'La sala está cerrada. Empezará a sonar en cuanto se abra.');
        else if (title) showStatus(title, playing ? 'Sonando' : 'En pausa');
        else            showStatus('', 'Esperando a que suene algo...');
    }

    listener.onUpdate  = (info) => { lastInfo = info; renderInfo(); };
    listener.onStatus  = (status) => {
        if (status === 'reconnecting') byId('room-status').textContent = 'Conexión perdida. Reconectando...';
        else renderInfo();
    };
    listener.onBlocked = (blocked) => byId('btn-unlock').classList.toggle('hidden', !blocked);
    listener.onGone    = () => {
        byId('join-code').classList.remove('hidden');
        showJoinForm('El enlace de esta sala ha cambiado. Pide el nuevo a quien dirige.');
    };
    byId('btn-unlock').addEventListener('click', () => listener.unlock());

    VOLUMES.forEach(({ id, key, apply }) => {
        const input = byId(id);
        const saved = parseFloat(localStorage.getItem(key));
        input.value = isNaN(saved) ? 80 : saved * 100;
        apply(input.value / 100);
        input.addEventListener('input', () => {
            apply(input.value / 100);
            localStorage.setItem(key, String(input.value / 100));
        });
    });
});
