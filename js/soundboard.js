/**
 * Soundboard - Motor de audio de los efectos de sonido
 * Reproduce efectos por encima de la música: cada disparo usa su propio Audio,
 * totalmente independiente del AudioPlayer principal.
 *
 * Solo se ocupa del sonido; los datos viven en CampaignManager y la interfaz en app.js.
 * Efecto: { id, name, src, volume (0-1), loop }
 */
class Soundboard {
    static VOLUME_KEY = 'bardicTunes_sfxVolume';
    static FADE_MS    = 400;
    static FINISHED_MS = 10000;   // tiempo que getVoices() recuerda los que acabaron solos

    constructor() {
        this.voices = new Set();   // sonidos en curso: { id, key, src, startedAt, audio, volume, gain, fadeTimer }
        this.finished = [];        // acabados solos hace poco: { voice, at }
        this.voiceCount = 0;

        const saved = parseFloat(localStorage.getItem(Soundboard.VOLUME_KEY));
        this.masterVolume = isNaN(saved) ? 0.8 : Math.max(0, Math.min(1, saved));

        // Callbacks para eventos externos
        this.onStateChange = null;   // cambió qué efectos están sonando
        this.onError       = null;   // (effect) no se pudo reproducir
    }

    /**
     * Lanza un efecto. Los puntuales se superponen si se repiten;
     * los de bucle funcionan como interruptor.
     */
    trigger(effect) {
        if (effect.loop && this.isPlaying(effect.id)) {
            this.stop(effect.id);
            return;
        }

        const audio = new Audio(effect.src);
        const voice = {
            id: effect.id, key: effect.id + ':' + Date.now().toString(36) + ':' + (++this.voiceCount),
            src: effect.src, startedAt: performance.now(),
            audio, volume: effect.volume, gain: 1, fadeTimer: null
        };
        audio.loop = !!effect.loop;
        this._applyVolume(voice);
        this.voices.add(voice);

        const fail = (e) => {
            if (!this.voices.has(voice)) return;   // ya se detuvo: no es un error real
            console.error('Error al reproducir el efecto:', effect.name, e);
            this._release(voice);
            if (this.onError) this.onError(effect);
        };
        audio.addEventListener('ended', () => {
            if (this.voices.has(voice) && !voice.fadeTimer) this.finished.push({ voice, at: performance.now() });
            this._release(voice);
        });
        audio.addEventListener('error', fail);
        audio.play().catch(fail);

        this._notify();
    }

    /** Detiene un efecto con un fundido corto (o de golpe si immediate) */
    stop(id, immediate = false) {
        this.finished = this.finished.filter(f => f.voice.id !== id);
        this._voicesOf(id, true).forEach(v => immediate ? this._release(v) : this._fadeOut(v));
        this._notify();
    }

    stopAll() {
        this.finished = [];
        this.voices.forEach(v => this._fadeOut(v));
        this._notify();
    }

    /** Aplica en vivo los cambios de volumen y bucle a lo que ya está sonando */
    updateEffect(effect) {
        const voices = this._voicesOf(effect.id);
        voices.forEach((v, i) => {
            v.volume = effect.volume;
            this._applyVolume(v);
            // Al activar el bucle con varios disparos superpuestos solo se repite el último
            v.audio.loop = !!effect.loop && i === voices.length - 1;
        });
    }

    setMasterVolume(value) {
        this.masterVolume = Math.max(0, Math.min(1, value));
        this.voices.forEach(v => this._applyVolume(v));
        localStorage.setItem(Soundboard.VOLUME_KEY, this.masterVolume.toString());
    }

    getMasterVolume() {
        return this.masterVolume;
    }

    isPlaying(id) {
        return this._voicesOf(id).length > 0;
    }

    /** Número de efectos distintos que están sonando */
    getPlayingCount() {
        return new Set([...this.voices].filter(v => !v.fadeTimer).map(v => v.id)).size;
    }

    /**
     * Sonidos para la sala: [{ key, src, volume, loop, elapsed }]. Los que acaban solos
     * siguen saliendo un rato; si uno desaparece es que se paró a mano. Así un oyente
     * con algo de retraso no se queda sin el final, ni se pierde un efecto muy corto.
     */
    getVoices() {
        const now = performance.now();
        this.finished = this.finished.filter(f => now - f.at < Soundboard.FINISHED_MS);
        return [...this.finished.map(f => f.voice), ...[...this.voices].filter(v => !v.fadeTimer)].map(v => ({
            key: v.key, src: v.src, volume: v.volume, loop: v.audio.loop, elapsed: (now - v.startedAt) / 1000
        }));
    }

    // ============================================
    // INTERNO
    // ============================================

    // Los sonidos que se están apagando ya no cuentan como activos
    _voicesOf(id, includeFading = false) {
        return [...this.voices].filter(v => v.id === id && (includeFading || !v.fadeTimer));
    }

    _applyVolume(voice) {
        voice.audio.volume = Math.max(0, Math.min(1, this.masterVolume * voice.volume * voice.gain));
    }

    _fadeOut(voice) {
        if (voice.fadeTimer) return;
        const start = performance.now();
        voice.fadeTimer = setInterval(() => {
            voice.gain = 1 - (performance.now() - start) / Soundboard.FADE_MS;
            if (voice.gain <= 0) this._release(voice);
            else this._applyVolume(voice);
        }, 25);
    }

    // Para el sonido y libera el Audio (corta también la descarga en curso)
    _release(voice) {
        if (!this.voices.delete(voice)) return;
        clearInterval(voice.fadeTimer);
        voice.audio.pause();
        voice.audio.removeAttribute('src');
        voice.audio.load();
        this._notify();
    }

    _notify() {
        if (this.onStateChange) this.onStateChange();
    }
}

window.Soundboard = Soundboard;
