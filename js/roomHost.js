/**
 * RoomHost - La sala vista por quien dirige
 * Publica en el servidor qué está sonando para que los oyentes lo reproduzcan a la vez.
 *
 * No sabe nada del reproductor ni de la interfaz: pide el estado con getState().
 * Estado: { music: { src, name, position, playing, loop } | null,
 *           voices: [{ key, src, volume, loop, elapsed }] }
 */
class RoomHost {
    static HEARTBEAT_MS = 5000;
    // Marca de esta pestaña: al recargar la página, la sala sigue abierta
    static OPEN_KEY = 'bardicTunes_roomOpen';

    constructor() {
        this.token     = null;
        this.code      = null;
        this.isOpen    = false;
        this.connected = true;    // ¿llegó el último envío?
        this.listeners = [];      // nombres de los oyentes

        this._session  = null;
        this._seq      = 0;
        this._takeOver = false;
        this._sending  = null;    // envío en curso
        this._pending  = false;   // hubo cambios durante el envío
        this._timer    = null;

        // Callbacks para eventos externos
        this.getState = null;     // () => estado
        this.onChange = null;     // cambió la sala: abierta/cerrada, oyentes, conexión...
        this.onLost   = null;     // (mensaje) la sala se cerró sin pedirlo
    }

    setToken(token) {
        this.token = token;
    }

    /** Lee el código de la sala propia */
    async load() {
        const res = await this._request('GET', '/api/room');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'HTTP ' + res.status);
        this.code = data.code;
        this._notify();
    }

    /** Abre la sala. Si otra pestaña la tenía abierta, esta toma el relevo. */
    async open() {
        if (this.isOpen) return;
        this._session  = Date.now().toString(36) + Math.random().toString(36).slice(2);
        this._seq      = 0;
        this._takeOver = true;
        this.isOpen    = true;
        this._timer    = setInterval(() => this.publish(), RoomHost.HEARTBEAT_MS);
        sessionStorage.setItem(RoomHost.OPEN_KEY, 'true');
        this._notify();
        await this.publish();
    }

    /** Vuelve a abrir la sala si esta pestaña la tenía abierta antes de recargar */
    async resume() {
        if (sessionStorage.getItem(RoomHost.OPEN_KEY) === 'true') await this.open();
    }

    async close() {
        if (!this.isOpen) return;
        this._stop();
        this._notify();
        await this._sending;   // un envío rezagado volvería a abrirla
        const res = await this._request('DELETE', '/api/room');
        if (!res.ok) throw new Error('HTTP ' + res.status);
    }

    /** Envía lo que suena ahora. Con un envío en curso, espera y manda solo lo último. */
    publish() {
        if (!this.isOpen) return Promise.resolve();
        if (this._sending) {
            this._pending = true;
            return this._sending;
        }
        this._sending = this._sendAll().finally(() => { this._sending = null; });
        return this._sending;
    }

    /** Al cerrar o recargar la página: que no siga sonando en la sala */
    leave() {
        if (!this.isOpen) return;
        this._request('PUT', '/api/room', this._body({ music: null, voices: [] }), true).catch(() => { /* ya no hay página */ });
    }

    /** Cambia el enlace; los oyentes actuales salen de la sala */
    async renewCode() {
        const res  = await this._request('POST', '/api/room/code');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'HTTP ' + res.status);
        this.code      = data.code;
        this.listeners = [];
        this._notify();
    }

    // ============================================
    // INTERNO
    // ============================================

    async _sendAll() {
        do {
            this._pending = false;
            await this._send();
        } while (this._pending && this.isOpen);
    }

    async _send() {
        let res, data;
        try {
            res  = await this._request('PUT', '/api/room', this._body(this.getState()));
            data = await res.json();
        } catch {
            res = null;   // sin conexión, o un proxy respondió con otra cosa
        }
        if (!this.isOpen) return;

        if (res && (res.status === 409 || res.status === 401)) {
            this._stop();
            this._notify();
            if (this.onLost) this.onLost(res.status === 401 ? 'La sesión ha caducado: vuelve a entrar para abrir la sala' : data.error);
            return;
        }
        this.connected = !!(res && res.ok);   // si falla, el siguiente latido lo reintenta
        if (this.connected) {
            this._takeOver = false;
            this.code      = data.code;
            this.listeners = data.listeners;
        }
        this._notify();
    }

    _body(state) {
        return { session: this._session, seq: ++this._seq, state, takeOver: this._takeOver };
    }

    _request(method, url, body, keepalive = false) {
        const headers = { 'Authorization': 'Bearer ' + this.token };
        if (body) headers['Content-Type'] = 'application/json';
        return fetch(url, { method, headers, keepalive, body: body ? JSON.stringify(body) : undefined });
    }

    _stop() {
        this.isOpen    = false;
        this.connected = true;
        this.listeners = [];
        clearInterval(this._timer);
        sessionStorage.removeItem(RoomHost.OPEN_KEY);
    }

    _notify() {
        if (this.onChange) this.onChange();
    }
}

window.RoomHost = RoomHost;
