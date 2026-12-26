/**
 * Arranca un server.js real para un test: puerto libre y datos en una carpeta temporal.
 * Nunca toca la carpeta data/ del proyecto.
 */
const { spawn } = require('node:child_process');
const fs   = require('node:fs');
const os   = require('node:os');
const path = require('node:path');
const { crearWav } = require('./audio');

const RAIZ       = path.join(__dirname, '..', '..');
const CONTRASENA = 'contraseña-de-prueba';

/** Crea una carpeta temporal con ficheros: { 'sub/cancion.wav': contenido } */
function crearCarpeta(ficheros = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bardic-test-'));
    for (const [nombre, contenido] of Object.entries(ficheros)) {
        const destino = path.join(dir, nombre);
        fs.mkdirSync(path.dirname(destino), { recursive: true });
        fs.writeFileSync(destino, contenido);
    }
    return dir;
}

function borrarCarpeta(dir) {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
}

/**
 * @param {Object}   opciones
 * @param {string[]} opciones.admins   - nombres con permiso para publicar el ejemplo
 * @param {string[]} opciones.carpetas - carpetas de música (MUSIC_FOLDERS)
 * @param {string}   opciones.proyecto - carpeta que hace de raíz del proyecto, con su propio
 *                                       config.js, music/... (por defecto, el proyecto real)
 */
async function arrancarServidor({ admins = [], carpetas = [], proyecto = null } = {}) {
    const dirDatos = crearCarpeta();
    if (proyecto) fs.copyFileSync(path.join(RAIZ, 'server.js'), path.join(proyecto, 'server.js'));

    const proceso = spawn(process.execPath, ['server.js'], {
        cwd: proyecto || RAIZ,
        env: {
            ...process.env,
            PORT:            '0',
            JWT_SECRET:      'secreto-solo-para-tests',
            BARDIC_DATA_DIR: dirDatos,
            ADMIN_USERS:     admins.join(','),
            MUSIC_FOLDERS:   carpetas.join(','),
            NODE_PATH:       path.join(RAIZ, 'node_modules')
        }
    });

    let salida = '';
    const url = await new Promise((resolve, reject) => {
        const leer = (trozo) => {
            salida += trozo;
            const m = salida.match(/http:\/\/localhost:(\d+)/);
            if (m) resolve('http://127.0.0.1:' + m[1]);
        };
        proceso.stdout.on('data', leer);
        proceso.stderr.on('data', leer);
        proceso.once('exit', () => reject(new Error('El servidor no arrancó:\n' + salida)));
    });

    return {
        url,
        dirDatos,
        sigueVivo: () => proceso.exitCode === null,

        /** Petición sin sesión. Un `cuerpo` que no sea Buffer se envía como JSON. */
        pedir: (metodo, ruta, cuerpo, cabeceras) => pedir(url, metodo, ruta, cuerpo, cabeceras),

        /** Registra un usuario y devuelve un cliente con su sesión iniciada. */
        async registrar(nombre) {
            const r = await pedir(url, 'POST', '/api/auth/register', { username: nombre, password: CONTRASENA });
            if (r.status !== 200) throw new Error('No se pudo registrar a ' + nombre + ': ' + JSON.stringify(r.datos));
            return crearCliente(url, nombre, r.datos.token);
        },

        async parar() {
            if (proceso.exitCode === null && proceso.signalCode === null) {
                const fin = new Promise(resolve => proceso.once('exit', resolve));
                proceso.kill();
                await fin;
            }
            borrarCarpeta(dirDatos);
        }
    };
}

async function pedir(url, metodo, ruta, cuerpo, cabeceras = {}) {
    const esJson = cuerpo !== undefined && !Buffer.isBuffer(cuerpo);
    const res = await fetch(url + ruta, {
        method:  metodo,
        headers: { ...(esJson ? { 'Content-Type': 'application/json' } : {}), ...cabeceras },
        body:    esJson ? JSON.stringify(cuerpo) : cuerpo
    });
    const bytes = Buffer.from(await res.arrayBuffer());
    let datos = bytes;
    if ((res.headers.get('content-type') || '').includes('json')) datos = JSON.parse(bytes.toString());
    return { status: res.status, datos };
}

function crearCliente(url, nombre, token) {
    const auth = { Authorization: 'Bearer ' + token };
    return {
        nombre,
        token,
        get:    (ruta)         => pedir(url, 'GET', ruta, undefined, auth),
        put:    (ruta, cuerpo) => pedir(url, 'PUT', ruta, cuerpo, auth),
        post:   (ruta, cuerpo) => pedir(url, 'POST', ruta, cuerpo, auth),
        borrar: (ruta)         => pedir(url, 'DELETE', ruta, undefined, auth),
        /** Sube un audio; con { sfx: true }, como efecto de sonido. */
        subir:  (fichero, { contenido = crearWav(), sfx = false } = {}) =>
            pedir(url, 'POST', '/api/upload' + (sfx ? '?type=sfx' : ''), contenido,
                { ...auth, 'X-File-Name': encodeURIComponent(fichero) })
    };
}

module.exports = { arrancarServidor, crearCarpeta, borrarCarpeta, CONTRASENA };
