/**
 * Carga una clase de js/ en Node, con dobles de lo que normalmente da el navegador.
 *
 *   const { Playlist, entorno } = cargarClase('playlist.js', 'Playlist');
 *
 * `entorno` permite preparar y comprobar lo que hace la clase:
 *   localStorage  - se puede rellenar antes de crear el objeto
 *   peticiones    - llamadas a fetch: [{ metodo, ruta, cabeceras, cuerpo }]
 *   responder     - (peticion) => ({ status, datos }); respuesta de fetch
 *   audios        - todos los Audio creados
 *   conexiones    - todos los EventSource creados
 *   sessionStorage
 *   reloj.ahora   - valor de performance.now()
 *   window        - el objeto global del navegador
 */
const fs   = require('node:fs');
const path = require('node:path');
const vm   = require('node:vm');

class AudioFalso {
    constructor(src = '') {
        Object.assign(this, { src, volume: 1, loop: false, currentTime: 0, duration: NaN, sonando: false });
        this.oyentes = {};
        this.errorAlSonar = null;   // si se asigna, play() falla con él
    }
    get paused() { return !this.sonando; }
    addEventListener(tipo, fn) { (this.oyentes[tipo] ||= []).push(fn); }
    /** Simula un evento del navegador: 'ended', 'loadedmetadata'... */
    emitir(tipo) { (this.oyentes[tipo] || []).forEach(fn => fn({ type: tipo })); }
    async play() {
        if (this.errorAlSonar) throw this.errorAlSonar;
        this.sonando = true;
        this.emitir('play');
    }
    pause() {
        if (!this.sonando) return;
        this.sonando = false;
        this.emitir('pause');
    }
    load() {}
    removeAttribute(nombre) { if (nombre === 'src') this.src = ''; }
}

function crearLocalStorage() {
    const datos = new Map();
    return {
        getItem:    (k)    => datos.has(k) ? datos.get(k) : null,
        setItem:    (k, v) => { datos.set(k, String(v)); },
        removeItem: (k)    => { datos.delete(k); }
    };
}

function cargarClase(fichero, nombre) {
    const entorno = {
        localStorage: crearLocalStorage(),
        sessionStorage: crearLocalStorage(),
        peticiones:   [],
        responder:    () => ({ status: 200, datos: {} }),
        audios:       [],
        conexiones:   [],
        reloj:        { ahora: 0 },
        window:       { location: { recargas: 0, reload() { this.recargas++; } } }
    };

    const globales = {
        window:       entorno.window,
        localStorage: entorno.localStorage,
        sessionStorage: entorno.sessionStorage,
        performance:  { now: () => entorno.reloj.ahora },
        console:      { log() {}, warn() {}, error() {} },
        Audio: class extends AudioFalso {
            constructor(src) { super(src); entorno.audios.push(this); }
        },
        EventSource: class {
            constructor(url) { this.url = url; this.readyState = 1; entorno.conexiones.push(this); }
            close() { this.readyState = 2; }
        },
        fetch: async (ruta, opciones = {}) => {
            const peticion = {
                metodo:    opciones.method || 'GET',
                ruta,
                cabeceras: opciones.headers || {},
                cuerpo:    opciones.body ? JSON.parse(opciones.body) : null
            };
            entorno.peticiones.push(peticion);
            const { status = 200, datos = {} } = await entorno.responder(peticion);
            return { ok: status < 400, status, json: async () => datos };
        }
    };

    const ruta   = path.join(__dirname, '..', '..', 'js', fichero);
    const codigo = fs.readFileSync(ruta, 'utf8').replace(/^\uFEFF/, '') + '\nreturn ' + nombre + ';';
    const clase  = vm.compileFunction(codigo, Object.keys(globales), { filename: ruta })(...Object.values(globales));
    return { [nombre]: clase, entorno };
}

module.exports = { cargarClase };
