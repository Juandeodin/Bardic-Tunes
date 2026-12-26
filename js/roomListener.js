/**
 * RoomListener - La sala vista por un oyente
 * Recibe del servidor qué suena y en qué segundo, y lo reproduce con sus propios Audio.
 *
 * Mensaje: { host, open, age, state } o { gone: true }. Ver RoomHost para el estado.
 */
class RoomListener {
    static MAX_DRIFT  = 1;      // segundos de desfase a partir de los que se corrige
    static MAX_LATE   = 3;      // un efecto puntual lanzado hace más segundos ya no se reproduce
    static FADE_MS    = 400;
    static RETRY_MS   = 3000;
    static SFX_POOL   = 8;
    // Clip de silencio para desbloquear los Audio
    static SILENCE    = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';

    constructor() {
        this.music       = new Audio();
        this.musicSrc    = null;
        this.musicVolume = 0.8;
        this.sfxVolume   = 0.8;
        this.voices      = new Map();   // key → { audio, volume, gain, fadeTimer }
        this.seen        = new Set();   // efectos ya reproducidos, para no repetirlos
        this.blocked     = false;       // el navegador no deja sonar sin un clic

        this._idle       = Array.from({ length: RoomListener.SFX_POOL }, () => this._createSfxAudio());
        this._state      = null;
        this._stateTime  = 0;           // performance.now() al que corresponde _state
        this._source     = null;
        this._retryTimer = null;

        // Callbacks para eventos externos
        this.onUpdate  = null;   // ({ host, open, title, playing })
        this.onStatus  = null;   // ('connected' | 'reconnecting')
        this.onBlocked = null;   // (blocked)
        this.onGone    = null;   // el código ya no vale

        this.music.addEventListener('loadedmetadata', () => this._syncMusic());
        // Si falla la descarga, el siguiente mensaje la vuelve a intentar
        this.music.addEventListener('error', () => { this.musicSrc = null; });
        this._applyMusicVolume();
    }

    // ============================================
    // CONEXIÓN
    // ============================================

    connect(code, name) {
        this.disconnect();
        const base   = '/api/rooms/' + encodeURIComponent(code);
        const source = new EventSource(base + '/events?name=' + encodeURIComponent(name));
        this._source = source;

        source.onopen    = () => { if (this.onStatus) this.onStatus('connected'); };
        source.onmessage = (e) => this.receive(JSON.parse(e.data));
        source.onerror   = () => {
            if (this.onStatus) this.onStatus('reconnecting');
            // Con un corte de red reintenta solo; ante una respuesta de error se rinde
            if (source.readyState !== 2) return;
            this._retryTimer = setTimeout(async () => {
                let status = 0;
                try { status = (await fetch(base)).status; } catch { /* sigue sin conexión */ }
                if (this._source !== source) return;
                if (status === 404) this.receive({ gone: true });
                else this.connect(code, name);
            }, RoomListener.RETRY_MS);
        };
    }

    /** Corta la conexión. Lo que suena continúa hasta el siguiente mensaje, o hasta silence(). */
    disconnect() {
        clearTimeout(this._retryTimer);
        if (this._source) this._source.close();
        this._source = null;
    }

    /** Aplica un mensaje del servidor */
    receive(message) {
        if (message.gone) {
            this.disconnect();
            this.silence();
            if (this.onGone) this.onGone();
            return;
        }
        this._state     = message.open ? message.state : null;
        this._stateTime = performance.now() - (message.age || 0);
        this._syncMusic();
        this._syncVoices();

        const music = this._state?.music;
        if (this.onUpdate) {
            this.onUpdate({ host: message.host, open: message.open, title: music?.name || '', playing: !!music?.playing });
        }
    }

    silence() {
        this._state = null;
        this._syncMusic();
        this._syncVoices();
    }

    // ============================================
    // SONIDO
    // ============================================

    /**
     * Hay que llamarlo dentro de un clic. iOS solo permite sonar sin interacción
     * a los Audio que ya se reprodujeron una vez con ella.
     */
    unlock() {
        this._setBlocked(false);
        if (!this.musicSrc) this._playSilence(this.music);
        this._idle.forEach(audio => this._playSilence(audio));
        this._syncMusic();
        this._syncVoices();
    }

    setMusicVolume(value) {
        this.musicVolume = Math.max(0, Math.min(1, value));
        this._applyMusicVolume();
    }

    setSfxVolume(value) {
        this.sfxVolume = Math.max(0, Math.min(1, value));
        this.voices.forEach(v => this._applyVoiceVolume(v));
    }

    // ============================================
    // INTERNO: MÚSICA
    // ============================================

    /** Segundos transcurridos desde que se tomó el estado */
    _elapsed() {
        return (performance.now() - this._stateTime) / 1000;
    }

    _syncMusic() {
        const wanted = this._state?.music;
        if (!wanted) {
            this.music.pause();
            this.musicSrc = null;
            return;
        }
        if (wanted.src !== this.musicSrc) {
            this.musicSrc  = wanted.src;
            this.music.src = wanted.src;
            this.music.load();
        }
        this.music.loop = wanted.loop;
        if (!wanted.playing) {
            this.music.pause();
            return;
        }

        const duration = this.music.duration;
        if (!(duration > 0)) return;   // al conocerla se vuelve a llamar (loadedmetadata)

        let target = wanted.position + this._elapsed();
        if (wanted.loop) target %= duration;
        else if (target >= duration) return;   // ya terminó: que acabe sola

        let drift = Math.abs(this.music.currentTime - target);
        if (wanted.loop) drift = Math.min(drift, duration - drift);   // principio y final se tocan
        if (drift > RoomListener.MAX_DRIFT || this.music.paused) this.music.currentTime = target;
        if (this.music.paused) this.music.play().catch(e => this._playFailed(e));
    }

    _applyMusicVolume() {
        this.music.volume = this.musicVolume;
    }

    // ============================================
    // INTERNO: EFECTOS
    // ============================================

    _syncVoices() {
        const wanted = this._state?.voices || [];
        const keys   = new Set(wanted.map(v => v.key));

        // Quien dirige mantiene un rato los que acaban solos: si falta uno, es que lo paró
        this.voices.forEach((voice, key) => { if (!keys.has(key)) this._fadeOut(key, voice); });
        this.seen.forEach(key => { if (!keys.has(key)) this.seen.delete(key); });

        wanted.forEach(v => {
            const voice = this.voices.get(v.key);
            if (voice) {
                voice.volume     = v.volume;
                voice.audio.loop = v.loop;
                this._applyVoiceVolume(voice);
                return;
            }
            const isNew = !this.seen.has(v.key);
            this.seen.add(v.key);
            if (v.loop || (isNew && v.elapsed + this._elapsed() <= RoomListener.MAX_LATE)) this._startVoice(v);
        });
    }

    _startVoice({ key, src, volume, loop }) {
        const audio = this._idle.pop() || this._createSfxAudio();
        const voice = { audio, volume, gain: 1, fadeTimer: null };
        this.voices.set(key, voice);
        audio.src  = src;
        audio.loop = loop;
        this._applyVoiceVolume(voice);
        audio.play().catch(e => {
            // Si mientras tanto se paró, no es un error
            if (this.voices.get(key) !== voice) return;
            this._release(key, voice);
            if (e.name === 'NotAllowedError' && !loop) this.seen.delete(key);
            this._playFailed(e);
        });
    }

    _createSfxAudio() {
        const audio = new Audio();
        const finish = () => {
            this.voices.forEach((voice, key) => { if (voice.audio === audio) this._release(key, voice); });
        };
        audio.addEventListener('ended', finish);
        audio.addEventListener('error', finish);
        return audio;
    }

    _applyVoiceVolume(voice) {
        voice.audio.volume = Math.max(0, Math.min(1, this.sfxVolume * voice.volume * voice.gain));
    }

    _fadeOut(key, voice) {
        if (voice.fadeTimer) return;
        const start = performance.now();
        voice.fadeTimer = setInterval(() => {
            voice.gain = 1 - (performance.now() - start) / RoomListener.FADE_MS;
            if (voice.gain <= 0) this._release(key, voice);
            else this._applyVoiceVolume(voice);
        }, 25);
    }

    // Para el sonido y guarda el Audio, ya desbloqueado, para otro efecto
    _release(key, voice) {
        if (!this.voices.delete(key)) return;
        clearInterval(voice.fadeTimer);
        voice.audio.pause();
        voice.audio.removeAttribute('src');
        voice.audio.load();
        this._idle.push(voice.audio);
    }

    // ============================================
    // INTERNO: BLOQUEO DEL NAVEGADOR
    // ============================================

    _playSilence(audio) {
        audio.src = RoomListener.SILENCE;
        audio.play().catch(() => { /* si sigue bloqueado, se verá al reproducir algo */ });
    }

    _playFailed(error) {
        if (error.name === 'NotAllowedError') this._setBlocked(true);
        else if (error.name !== 'AbortError') console.error('Error al reproducir:', error);
    }

    _setBlocked(blocked) {
        if (this.blocked === blocked) return;
        this.blocked = blocked;
        if (this.onBlocked) this.onBlocked(blocked);
    }
}

window.RoomListener = RoomListener;
