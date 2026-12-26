/**
 * Servidor Express para Bardic Tunes
 * Permite escanear carpetas de música y servir archivos estáticos
 */

const express = require('express');
const fs      = require('fs');
const path    = require('path');
const vm      = require('vm');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const crypto  = require('crypto');

const app  = express();
const PORT = process.env.PORT || 3000;

// JWT secret — configura JWT_SECRET en variables de entorno en producción
const JWT_SECRET = process.env.JWT_SECRET || (() => {
    const s = crypto.randomBytes(32).toString('hex');
    console.warn('\n⚠️  JWT_SECRET no configurado. Generando secreto temporal.');
    console.warn('   Los tokens expirarán al reiniciar el servidor.');
    console.warn('   Configura la variable de entorno JWT_SECRET para persistencia.\n');
    return s;
})();

// Directorios de datos de usuario (persistidos con volumen Docker)
// BARDIC_DATA_DIR permite usar otra carpeta (los tests usan una temporal)
const DATA_DIR      = path.resolve(process.env.BARDIC_DATA_DIR || path.join(__dirname, 'data'));
const CAMPAIGNS_DIR = path.join(DATA_DIR, 'campaigns');
const USERS_FILE    = path.join(DATA_DIR, 'users.json');
// Carpeta donde cada usuario sube su propia música ("Mis canciones importadas")
const UPLOADS_DIR   = path.join(DATA_DIR, 'uploads');
// Contenido de ejemplo publicado por un admin: instantánea + una copia de sus audios
const EXAMPLE_DIR       = path.join(DATA_DIR, 'example');
const EXAMPLE_FILE      = path.join(EXAMPLE_DIR, 'example.json');
const EXAMPLE_AUDIO_DIR = path.join(EXAMPLE_DIR, 'audio');
// Código de la sala de cada usuario: { userId: codigo }
const ROOMS_FILE = path.join(DATA_DIR, 'rooms.json');

// Usuarios que pueden publicar el contenido de ejemplo (nombres separados por coma)
const ADMIN_USERS = (process.env.ADMIN_USERS || '')
    .split(',')
    .map(n => n.trim().toLowerCase())
    .filter(Boolean);

if (!fs.existsSync(DATA_DIR))      fs.mkdirSync(DATA_DIR,      { recursive: true });
if (!fs.existsSync(CAMPAIGNS_DIR)) fs.mkdirSync(CAMPAIGNS_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR))   fs.mkdirSync(UPLOADS_DIR,   { recursive: true });

// Etiqueta de la carpeta virtual que verá el usuario en Bardic Tunes
const IMPORTED_FOLDER_LABEL = 'Mis canciones importadas';

// Carpeta que muestran las canciones del contenido de ejemplo
const EXAMPLE_FOLDER_LABEL = 'Ejemplo';

// Subcarpeta, dentro de las subidas de cada usuario, para los efectos del soundboard
const SFX_SUBFOLDER = 'efectos';

// ============================================
// HELPERS: DATOS DE USUARIO
// ============================================

function readUsers() {
    if (!fs.existsSync(USERS_FILE)) return [];
    try { return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); }
    catch { return []; }
}

function writeUsers(users) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function readCampaigns(userId) {
    const file = path.join(CAMPAIGNS_DIR, userId + '.json');
    if (!fs.existsSync(file)) return { campaigns: [], activeCampaignId: null };
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch { return { campaigns: [], activeCampaignId: null }; }
}

function writeCampaigns(userId, data) {
    const file = path.join(CAMPAIGNS_DIR, userId + '.json');
    fs.mkdirSync(CAMPAIGNS_DIR, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
}

function verifyToken(req) {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7);
    try { return jwt.verify(token, JWT_SECRET); }
    catch { return null; }
}

function isAdmin(payload) {
    return ADMIN_USERS.includes(String(payload.username || '').toLowerCase());
}

/**
 * Nombre de carpeta seguro (en disco) para las subidas de un usuario.
 * Usa el nombre del usuario (los nombres son únicos), saneado para el sistema
 * de ficheros; si quedara vacío, recurre al userId.
 */
function safeUserFolder(username, userId) {
    let name = String(username || '')
        .replace(/[\/\\]/g, ' ')          // sin separadores de ruta
        .replace(/\.\./g, ' ')            // sin traversal
        .replace(/[<>:"|?*\x00-\x1f]/g, '') // caracteres inválidos en Windows
        .trim();
    if (!name) name = String(userId || '').replace(/[^a-z0-9_\-]/gi, '');
    return name || 'usuario';
}

/** Sanea el nombre de un fichero subido (sin ruta, sin caracteres peligrosos). */
function safeFileName(name) {
    return path.basename(String(name || ''))
        .replace(/[<>:"|?*\x00-\x1f]/g, '_')
        .replace(/^\.+/, '')   // que no empiece por punto
        .trim();
}

/** Devuelve los tracks (metadatos) subidos por un usuario. */
function listUserUploads(username, userId) {
    const folder = safeUserFolder(username, userId);
    const dir    = path.join(UPLOADS_DIR, folder);
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir)
        .filter(f => SUPPORTED_FORMATS.includes(path.extname(f).toLowerCase()))
        .map(f => uploadedTrackMeta(folder, f))
        .sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));
}

/** Construye los metadatos de un track subido, tal como los espera el frontend. */
function uploadedTrackMeta(folder, fileName) {
    const ext = path.extname(fileName).toLowerCase();
    const src = '/user-music/' + encodeURIComponent(folder) + '/' + encodeURIComponent(fileName);
    return {
        name:        cleanFileName(fileName),
        displayName: cleanFileName(fileName),
        fileName:    fileName,
        folder:      IMPORTED_FOLDER_LABEL,
        path:        IMPORTED_FOLDER_LABEL + '/' + fileName,
        src:         src,
        extension:   ext,
        isFromServer: true,
        isImported:  true
    };
}

/** Metadatos de un efecto de sonido subido (soundboard). */
function uploadedSfxMeta(folder, fileName) {
    return {
        name:     cleanFileName(fileName) || fileName,
        fileName: fileName,
        src:      '/user-music/' + encodeURIComponent(folder) + '/' + SFX_SUBFOLDER + '/' + encodeURIComponent(fileName)
    };
}

/**
 * Crea un fichero nuevo sin pisar ninguno existente: si el nombre está ocupado
 * prueba con "nombre (2).ext", "nombre (3).ext"...
 * El flag 'wx' reserva el nombre de forma atómica.
 */
function openUniqueFile(dir, fileName) {
    const ext  = path.extname(fileName);
    const base = fileName.slice(0, fileName.length - ext.length);
    for (let n = 1; ; n++) {
        const name = n === 1 ? fileName : `${base} (${n})${ext}`;
        try { return { name, fd: fs.openSync(path.join(dir, name), 'wx') }; }
        catch (e) { if (e.code !== 'EEXIST') throw e; }
    }
}

// ============================================
// HELPERS: CONTENIDO DE EJEMPLO
// ============================================

function readExample() {
    try { return JSON.parse(fs.readFileSync(EXAMPLE_FILE, 'utf8')); }
    catch { return { campaigns: [], soundEffects: [], soundFolders: [] }; }
}

function hasExample() {
    const { campaigns, soundEffects } = readExample();
    return campaigns.length > 0 || soundEffects.length > 0;
}

/**
 * Prepara un audio para el ejemplo. Los subidos por el admin se copian con su hash
 * como nombre: las copias de los usuarios sobreviven aunque el admin borre el original,
 * y volver a publicar no duplica ficheros. La música del servidor ya es común a todos.
 * @returns {Promise<{src: string, fileName: string|null}|null>} null si el audio no está disponible
 */
async function publishAudio(src) {
    if (!src) return null;
    if (!src.startsWith('/user-music/')) return { src, fileName: null };
    try {
        const file = path.join(UPLOADS_DIR, decodeURIComponent(src.slice('/user-music/'.length)));
        const ext  = path.extname(file).toLowerCase();
        if (!file.startsWith(UPLOADS_DIR + path.sep) || !SUPPORTED_FORMATS.includes(ext)) return null;

        const content  = await fs.promises.readFile(file);
        const fileName = crypto.createHash('sha256').update(content).digest('hex').slice(0, 32) + ext;
        const dest     = path.join(EXAMPLE_AUDIO_DIR, fileName);
        if (!fs.existsSync(dest)) {
            // Temporal + renombrar: nunca queda un audio a medias con el nombre definitivo
            const tmp = dest + '.' + crypto.randomUUID() + '.tmp';
            await fs.promises.writeFile(tmp, content);
            await fs.promises.rename(tmp, dest);
        }
        return { src: '/example-music/' + fileName, fileName };
    } catch (e) {
        if (e.code === 'ENOENT' || e instanceof URIError) return null;
        throw e;
    }
}

/** Construye la instantánea a partir de los datos del admin. Omite los audios no disponibles. */
async function buildExample(data) {
    let skipped = 0;

    const campaigns = [];
    for (const c of data.campaigns || []) {
        const tracks = [];
        for (const t of c.tracks || []) {
            const audio = await publishAudio(t.src);
            if (!audio) { skipped++; continue; }
            // El path de una canción subida solo es único dentro de su usuario
            const track = audio.fileName
                ? { ...t, src: audio.src, path: EXAMPLE_FOLDER_LABEL + '/' + audio.fileName, folder: EXAMPLE_FOLDER_LABEL }
                : t;
            if (!tracks.some(x => x.path === track.path)) tracks.push(track);
        }
        campaigns.push({ id: c.id, name: c.name, description: c.description || '', tracks, tags: c.tags || [] });
    }

    const soundEffects = [];
    for (const s of data.soundEffects || []) {
        const audio = await publishAudio(s.src);
        if (!audio) { skipped++; continue; }
        soundEffects.push({ ...s, src: audio.src, fileName: audio.fileName || s.fileName });
    }

    return { example: { campaigns, soundEffects, soundFolders: data.soundFolders || [] }, skipped };
}

// Formatos de audio soportados
const SUPPORTED_FORMATS = ['.mp3', '.ogg', '.wav', '.flac', '.m4a', '.aac', '.webm'];

// Carpetas de música ya escaneadas: alias público → ruta en disco
const absoluteFoldersMap = new Map();

// ============================================
// HELPERS: CARPETAS DE MÚSICA PERMITIDAS
// ============================================

/** Ruta en disco de una carpeta pedida o configurada; las relativas parten del proyecto. */
function resolveMusicFolder(folder) {
    if (path.isAbsolute(folder)) return path.normalize(folder);
    return path.join(__dirname, path.normalize(folder).replace(/^(\.\.[\/\\])+/, ''));
}

/** Carpetas de la variable de entorno MUSIC_FOLDERS (separadas por coma). */
function getEnvFolders() {
    return (process.env.MUSIC_FOLDERS || '').split(',').map(f => f.trim()).filter(Boolean);
}

/** Carpetas de config.js. Es un script del navegador, así que se evalúa con un `window` vacío. */
function getConfigFolders() {
    try {
        const window = {};
        vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'config.js'), 'utf8'), { window });
        return Array.from(window.MUSIC_CONFIG.folders || []).filter(f => typeof f === 'string' && f.trim());
    } catch (e) {
        console.warn('⚠️  No se pudieron leer las carpetas de config.js:', e.message);
        return [];
    }
}

function isInside(parent, child) {
    const rel = path.relative(parent, child);
    return !path.isAbsolute(rel) && rel.split(path.sep)[0] !== '..';
}

/** Solo se pueden escanear las carpetas configuradas, music/ y lo que cuelgue de ellas. */
function isAllowedMusicFolder(fullPath) {
    return ['music', ...getEnvFolders(), ...getConfigFolders()]
        .some(folder => isInside(resolveMusicFolder(folder), fullPath));
}

/** Registra una carpeta de música y devuelve su alias público, que no expone la ruta en disco. */
function registerMusicFolder(fullPath) {
    const alias = 'abs_' + path.basename(fullPath) + '_' + Math.abs(hashCode(fullPath));
    absoluteFoldersMap.set(alias, fullPath);
    return alias;
}

// Las configuradas se registran ya: tras un reinicio, las URLs que usan
// las pestañas y salas abiertas tienen que seguir funcionando.
[...getEnvFolders(), ...getConfigFolders()].forEach(folder => registerMusicFolder(resolveMusicFolder(folder)));

// ============================================
// HELPERS: SALAS
// ============================================
// No se retransmite audio: quien dirige publica qué suena y en qué segundo, y cada
// oyente reproduce los mismos ficheros. Solo el código se guarda en disco.

const ROOM_CODE_CHARS    = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // sin caracteres que se confundan
const ROOM_MAX_LISTENERS = 50;
const ROOM_MAX_VOICES    = 50;
const ROOM_KEEPALIVE_MS  = 20 * 1000;    // que un proxy no corte la conexión por inactividad
// Los navegadores frenan los temporizadores de una pestaña oculta a uno por minuto
const ROOM_EXPIRE_MS     = 150 * 1000;
const ROOM_AUDIO_PATHS   = ['/user-music/', '/example-music/', '/absolute-music/', '/music/'];

const roomCodes = readRoomCodes();   // userId → código
const rooms     = new Map();         // userId → { session, seq, state, receivedAt, listeners }

function readRoomCodes() {
    try { return new Map(Object.entries(JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf8')))); }
    catch { return new Map(); }
}

function newRoomCode(userId) {
    const used = new Set(roomCodes.values());
    let code;
    do {
        code = Array.from({ length: 8 }, () => ROOM_CODE_CHARS[crypto.randomInt(ROOM_CODE_CHARS.length)]).join('');
    } while (used.has(code));
    roomCodes.set(userId, code);
    const tmp = ROOMS_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(roomCodes)));
    fs.renameSync(tmp, ROOMS_FILE);
    return code;
}

function getRoomCode(userId) {
    return roomCodes.get(userId) || newRoomCode(userId);
}

/** Sala de un usuario. Existe aunque esté cerrada (session null): puede haber oyentes esperando. */
function getRoom(userId) {
    if (!rooms.has(userId)) {
        rooms.set(userId, { session: null, seq: 0, state: null, receivedAt: 0, listeners: new Set() });
    }
    return rooms.get(userId);
}

/** Busca una sala por su código → { room, host } o null */
function findRoom(code) {
    const wanted = String(code).toUpperCase();
    const entry  = [...roomCodes].find(([, c]) => c === wanted);
    const user   = entry && readUsers().find(u => u.id === entry[0]);
    return user ? { room: getRoom(user.id), host: user.username } : null;
}

function roomNumber(value, max) {
    return Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : 0;
}

/** Solo audios de este servidor: nadie debe poder hacer que los oyentes carguen otra cosa. */
function isRoomAudio(src) {
    return typeof src === 'string' && src.length <= 2000 && ROOM_AUDIO_PATHS.some(p => src.startsWith(p));
}

/** Se queda con los campos conocidos del estado que envía quien dirige. */
function cleanRoomState(state) {
    const music  = state?.music;
    const voices = Array.isArray(state?.voices) ? state.voices : [];
    return {
        music: isRoomAudio(music?.src) ? {
            src:      music.src,
            name:     String(music.name || '').slice(0, 200),
            position: roomNumber(music.position, 1e6),
            playing:  !!music.playing,
            loop:     !!music.loop
        } : null,
        voices: voices.filter(v => v && isRoomAudio(v.src)).slice(-ROOM_MAX_VOICES).map(v => ({
            key:     String(v.key).slice(0, 80),
            src:     v.src,
            volume:  roomNumber(v.volume, 1),
            loop:    !!v.loop,
            elapsed: roomNumber(v.elapsed, 1e6)
        }))
    };
}

/** Mensaje para los oyentes. `age`: ms desde que llegó el estado, para no depender de sus relojes. */
function roomMessage(room, host) {
    const message = { host, open: !!room.session };
    if (message.open) Object.assign(message, { age: Date.now() - room.receivedAt, state: room.state });
    return 'data: ' + JSON.stringify(message) + '\n\n';
}

function broadcastRoom(room, host) {
    const message = roomMessage(room, host);
    room.listeners.forEach(l => l.res.write(message));
}

function closeRoom(room, host) {
    room.session = null;
    room.state   = null;
    broadcastRoom(room, host);
}

function listenerNames(room) {
    return [...room.listeners].map(l => l.name);
}

setInterval(() => {
    rooms.forEach(room => room.listeners.forEach(l => l.res.write(':\n\n')));
}, ROOM_KEEPALIVE_MS).unref();

setInterval(() => {
    rooms.forEach((room, userId) => {
        if (!room.session || Date.now() - room.receivedAt < ROOM_EXPIRE_MS) return;
        closeRoom(room, readUsers().find(u => u.id === userId)?.username || '');
    });
}, 10 * 1000).unref();

// Body parser para rutas API
app.use(express.json({ limit: '10mb' }));

// Servir la música subida por los usuarios ("Mis canciones importadas").
app.use('/user-music', express.static(UPLOADS_DIR));

// Audios del contenido de ejemplo, comunes a todos los usuarios
app.use('/example-music', express.static(EXAMPLE_AUDIO_DIR));

// Frontend. Solo se sirve lo de esta lista: el resto del proyecto (data/, server.js...)
// no es público. No servir nunca la raíz entera: un bloqueo por ruta se puede esquivar.
for (const dir of ['css', 'js', 'music']) {
    app.use('/' + dir, express.static(path.join(__dirname, dir)));
}
app.get(['/', '/index.html'], (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));
// Página de los oyentes de una sala
app.get(['/sala', '/sala/:code'], (_req, res) => res.sendFile(path.join(__dirname, 'sala.html')));
app.get('/config.js', (_req, res) => res.sendFile(path.join(__dirname, 'config.js')));

// Servir los audios de las carpetas ya escaneadas por /api/files
app.use('/absolute-music', (req, res, next) => {
    let urlPath;
    try { urlPath = decodeURIComponent(req.path); }
    catch { return next(); }

    const [, alias, ...rest] = urlPath.split('/');
    const folder = absoluteFoldersMap.get(alias);
    if (!folder) return next();

    const filePath = path.join(folder, ...rest);
    if (!isInside(folder, filePath) || !SUPPORTED_FORMATS.includes(path.extname(filePath).toLowerCase())) return next();
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return next();
    res.sendFile(filePath);
});

/**
 * AUTH: Registro de nuevo usuario
 * POST /api/auth/register
 */
app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password || typeof username !== 'string' || typeof password !== 'string')
        return res.status(400).json({ error: 'Nombre de usuario y contraseña requeridos' });

    const trimName = username.trim();
    if (trimName.length < 3 || trimName.length > 30)
        return res.status(400).json({ error: 'El nombre debe tener entre 3 y 30 caracteres' });
    if (!/^[\w\s\-áéíóúàèìòùñüÁÉÍÓÚÀÈÌÒÙÑÜ]+$/u.test(trimName))
        return res.status(400).json({ error: 'El nombre contiene caracteres no permitidos' });
    if (password.length < 6)
        return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });

    const users = readUsers();
    if (users.find(u => u.username.toLowerCase() === trimName.toLowerCase()))
        return res.status(409).json({ error: 'Ese nombre de aventurero ya existe' });

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = {
        id:           Date.now().toString(36) + Math.random().toString(36).slice(2),
        username:     trimName,
        passwordHash,
        createdAt:    Date.now()
    };
    users.push(newUser);
    writeUsers(users);

    const token = jwt.sign(
        { userId: newUser.id, username: newUser.username },
        JWT_SECRET,
        { expiresIn: '7d' }
    );
    res.json({ token, username: newUser.username });
});

/**
 * AUTH: Inicio de sesión
 * POST /api/auth/login
 */
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password || typeof username !== 'string' || typeof password !== 'string')
        return res.status(400).json({ error: 'Faltan credenciales' });

    const users = readUsers();
    const user  = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());
    if (!user)
        return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match)
        return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });

    const token = jwt.sign(
        { userId: user.id, username: user.username },
        JWT_SECRET,
        { expiresIn: '7d' }
    );
    res.json({ token, username: user.username });
});

/**
 * DATOS: Obtener playlists del usuario autenticado
 * GET /api/campaigns
 */
app.get('/api/campaigns', (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });
    const safeId = payload.userId.replace(/[^a-z0-9_\-]/gi, '');
    res.json({ ...readCampaigns(safeId), isAdmin: isAdmin(payload), hasExample: hasExample() });
});

/**
 * DATOS: Guardar playlists del usuario autenticado
 * PUT /api/campaigns
 */
app.put('/api/campaigns', (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });
    const { campaigns, activeCampaignId, tutorialSeen, soundEffects, soundFolders } = req.body || {};
    if (!Array.isArray(campaigns))
        return res.status(400).json({ error: 'Datos inválidos' });
    const safeId = payload.userId.replace(/[^a-z0-9_\-]/gi, '');
    const saved  = readCampaigns(safeId);
    writeCampaigns(safeId, {
        campaigns,
        activeCampaignId: activeCampaignId || null,
        tutorialSeen: !!tutorialSeen,
        // Una pestaña con el frontend antiguo no envía los efectos: no borrarlos
        soundEffects: Array.isArray(soundEffects) ? soundEffects : (saved.soundEffects || []),
        soundFolders: Array.isArray(soundFolders) ? soundFolders : (saved.soundFolders || [])
    });
    res.json({ ok: true });
});

/**
 * EJEMPLO: Obtener el contenido de ejemplo publicado
 * GET /api/example → { campaigns, soundEffects, soundFolders }
 */
app.get('/api/example', (req, res) => {
    if (!verifyToken(req)) return res.status(401).json({ error: 'No autenticado' });
    res.json(readExample());
});

/**
 * EJEMPLO: Publicar como ejemplo todo lo guardado en la cuenta del admin
 * POST /api/example → { campaigns, tracks, soundEffects, skipped } (cantidades)
 * Reemplaza la publicación anterior; las copias que ya tienen los usuarios no cambian.
 */
app.post('/api/example', async (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });
    if (!isAdmin(payload)) return res.status(403).json({ error: 'Solo un administrador puede publicar el ejemplo' });

    try {
        fs.mkdirSync(EXAMPLE_AUDIO_DIR, { recursive: true });
        const safeId = payload.userId.replace(/[^a-z0-9_\-]/gi, '');
        const { example, skipped } = await buildExample(readCampaigns(safeId));

        const tmp = EXAMPLE_FILE + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(example));
        fs.renameSync(tmp, EXAMPLE_FILE);

        res.json({
            campaigns:    example.campaigns.length,
            tracks:       example.campaigns.reduce((n, c) => n + c.tracks.length, 0),
            soundEffects: example.soundEffects.length,
            skipped
        });
    } catch (e) {
        console.error('Error publicando el ejemplo:', e);
        res.status(500).json({ error: 'No se pudo publicar el ejemplo' });
    }
});

/**
 * SUBIDAS: Listar la música importada del usuario autenticado
 * GET /api/my-uploads → { files: [...] }
 */
app.get('/api/my-uploads', (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });
    res.json({ files: listUserUploads(payload.username, payload.userId) });
});

/**
 * SUBIDAS: Subir un fichero de audio a la carpeta del usuario
 * POST /api/upload            → música importada
 * POST /api/upload?type=sfx   → efecto de sonido (nunca pisa uno existente)
 *   Header  X-File-Name: <nombre.ext>  (codificado con encodeURIComponent)
 *   Body    bytes crudos del fichero (Content-Type de audio/octet-stream)
 * Devuelve los metadatos del fichero ya guardado en el servidor.
 */
app.post('/api/upload', (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });

    let rawName;
    try { rawName = decodeURIComponent(req.headers['x-file-name'] || ''); }
    catch { rawName = req.headers['x-file-name'] || ''; }

    const isSfx  = req.query.type === 'sfx';
    let fileName = safeFileName(rawName);
    const ext = path.extname(fileName).toLowerCase();
    if (!fileName || !SUPPORTED_FORMATS.includes(ext))
        return res.status(400).json({ error: 'Formato de audio no soportado' });

    const folder = safeUserFolder(payload.username, payload.userId);
    const dir    = isSfx ? path.join(UPLOADS_DIR, folder, SFX_SUBFOLDER) : path.join(UPLOADS_DIR, folder);

    let fd;
    try {
        fs.mkdirSync(dir, { recursive: true });
        if (isSfx) ({ name: fileName, fd } = openUniqueFile(dir, fileName));
    } catch {
        return res.status(500).json({ error: 'Error al guardar el fichero' });
    }

    const dest = path.join(dir, fileName);
    const ws   = fs.createWriteStream(dest, fd === undefined ? {} : { fd });
    let failed = false;

    ws.on('error', () => {
        failed = true;
        try { fs.unlinkSync(dest); } catch { /* noop */ }
        if (!res.headersSent) res.status(500).json({ error: 'Error al guardar el fichero' });
    });
    req.on('error', () => { failed = true; ws.destroy(); });
    // Subida interrumpida: no dejar un fichero a medias
    ws.on('close', () => {
        if (failed) fs.unlink(dest, () => { /* puede que ya no exista */ });
    });
    ws.on('finish', () => {
        if (failed) return;
        res.json(isSfx ? uploadedSfxMeta(folder, fileName) : uploadedTrackMeta(folder, fileName));
    });

    req.pipe(ws);
});

/**
 * SUBIDAS: Borrar un fichero importado del usuario
 * DELETE /api/upload?file=<nombre.ext>[&type=sfx]
 */
app.delete('/api/upload', (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });

    const fileName = safeFileName(req.query.file);
    if (!fileName) return res.status(400).json({ error: 'Fichero requerido' });

    const folder   = safeUserFolder(payload.username, payload.userId);
    const subdir   = req.query.type === 'sfx' ? SFX_SUBFOLDER : '';
    const filePath = path.join(UPLOADS_DIR, folder, subdir, fileName);
    if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); }
        catch { return res.status(500).json({ error: 'No se pudo borrar' }); }
    }
    res.json({ ok: true });
});

/**
 * SALAS: Estado de la sala propia
 * GET /api/room → { code, open, listeners: [nombre] }
 */
app.get('/api/room', (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });
    const room = getRoom(payload.userId);
    res.json({ code: getRoomCode(payload.userId), open: !!room.session, listeners: listenerNames(room) });
});

/**
 * SALAS: Abrir la sala o actualizar lo que suena
 * PUT /api/room  { session, seq, state: { music, voices }, takeOver }
 * `session` identifica a la pestaña que emite. Solo una a la vez: el resto recibe 409,
 * salvo que envíe takeOver para tomar el relevo.
 */
app.put('/api/room', (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });

    const { session, seq, state, takeOver } = req.body || {};
    if (!session || typeof session !== 'string' || !state || typeof state !== 'object')
        return res.status(400).json({ error: 'Datos inválidos' });

    const room = getRoom(payload.userId);
    if (room.session && room.session !== session && !takeOver)
        return res.status(409).json({ error: 'La sala se está emitiendo desde otra pestaña' });

    // Una petición adelantada por otra más reciente no debe deshacerla
    const number = roomNumber(seq, Number.MAX_SAFE_INTEGER);
    if (room.session !== session || number >= room.seq) {
        Object.assign(room, { session, seq: number, state: cleanRoomState(state), receivedAt: Date.now() });
        broadcastRoom(room, payload.username);
    }
    res.json({ code: getRoomCode(payload.userId), listeners: listenerNames(room) });
});

/**
 * SALAS: Cerrar la sala. Los oyentes siguen conectados, a la espera de que se reabra.
 * DELETE /api/room
 */
app.delete('/api/room', (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });
    closeRoom(getRoom(payload.userId), payload.username);
    res.json({ ok: true });
});

/**
 * SALAS: Cambiar el código. El enlace anterior deja de valer y sus oyentes salen.
 * POST /api/room/code → { code }
 */
app.post('/api/room/code', (req, res) => {
    const payload = verifyToken(req);
    if (!payload) return res.status(401).json({ error: 'No autenticado' });
    const code = newRoomCode(payload.userId);
    const room = getRoom(payload.userId);
    room.listeners.forEach(l => l.res.end('data: {"gone":true}\n\n'));
    room.listeners.clear();
    res.json({ code });
});

/**
 * SALAS (público): Comprobar un código
 * GET /api/rooms/:code → { host, open, full }
 */
app.get('/api/rooms/:code', (req, res) => {
    const found = findRoom(req.params.code);
    if (!found) return res.status(404).json({ error: 'Esa sala no existe' });
    const { room, host } = found;
    res.json({ host, open: !!room.session, full: room.listeners.size >= ROOM_MAX_LISTENERS });
});

/**
 * SALAS (público): Escuchar una sala (Server-Sent Events)
 * GET /api/rooms/:code/events?name=<nombre>
 * Envía { host, open, age, state } al entrar y en cada cambio; { gone: true } si cambia el código.
 */
app.get('/api/rooms/:code/events', (req, res) => {
    const found = findRoom(req.params.code);
    if (!found) return res.status(404).json({ error: 'Esa sala no existe' });
    const { room, host } = found;
    if (room.listeners.size >= ROOM_MAX_LISTENERS) return res.status(503).json({ error: 'La sala está llena' });

    const name     = String(req.query.name || '').trim().slice(0, 30) || 'Aventurero';
    const listener = { name, res };
    room.listeners.add(listener);
    res.on('close', () => room.listeners.delete(listener));

    res.writeHead(200, {
        'Content-Type':      'text/event-stream',
        'Cache-Control':     'no-cache, no-transform',
        'X-Accel-Buffering': 'no'   // nginx: no retener los mensajes
    });
    res.write(roomMessage(room, host));
});

/**
 * API: Obtener configuración del servidor (carpetas desde variables de entorno)
 * GET /api/server-config
 * Lee MUSIC_FOLDERS (separadas por coma) y las devuelve al cliente
 */
app.get('/api/server-config', (req, res) => {
    res.json({ folders: getEnvFolders() });
});

/**
 * API: Obtener lista de archivos de una carpeta (recursivo)
 * GET /api/files?folder=music/ROL
 * Devuelve todos los archivos de la carpeta y sus subcarpetas.
 * Solo carpetas permitidas (ver isAllowedMusicFolder); el resto, 403.
 */
app.get('/api/files', (req, res) => {
    const folderPath = req.query.folder;
    
    if (!folderPath || typeof folderPath !== 'string') {
        return res.status(400).json({ error: 'Parámetro "folder" requerido' });
    }
    
    const isAbsolute = path.isAbsolute(folderPath);
    const fullPath   = resolveMusicFolder(folderPath);
    if (!isAllowedMusicFolder(fullPath)) {
        return res.status(403).json({ error: `Carpeta no configurada: ${folderPath}` });
    }

    const alias = registerMusicFolder(fullPath);

    // Verificar que la carpeta existe
    if (!fs.existsSync(fullPath)) {
        return res.status(404).json({ error: `Carpeta no encontrada: ${folderPath}` });
    }
    
    if (!fs.statSync(fullPath).isDirectory()) {
        return res.status(400).json({ error: `No es una carpeta: ${folderPath}` });
    }
    
    try {
        // Escanear recursivamente la carpeta y subcarpetas
        // Usar solo el nombre de la carpeta base, no todo el path
        const baseFolderName = path.basename(fullPath);
        const files = scanFolderRecursive(fullPath, baseFolderName, isAbsolute, alias, fullPath);
        res.json({
            folder: folderPath,
            files: files,
            totalFiles: files.length,
            isAbsolute: isAbsolute
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * API: Obtener estructura completa de carpetas de música
 * GET /api/music-tree
 */
app.get('/api/music-tree', (req, res) => {
    const musicPath = path.join(__dirname, 'music');
    
    if (!fs.existsSync(musicPath)) {
        return res.json({ folders: [] });
    }
    
    try {
        const tree = scanMusicTree(musicPath, 'music');
        res.json(tree);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/** Codifica una ruta para usarla como URL: sin esto, un «#» o un «%» en el nombre la rompen. */
function encodeUrlPath(route) {
    return route.split('/').map(encodeURIComponent).join('/');
}

/**
 * Escanea una carpeta y devuelve archivos de audio
 */
function scanFolder(fullPath, relativePath) {
    const items = fs.readdirSync(fullPath);
    const files = [];
    
    for (const item of items) {
        const itemPath = path.join(fullPath, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isFile()) {
            const ext = path.extname(item).toLowerCase();
            if (SUPPORTED_FORMATS.includes(ext)) {
                files.push({
                    name: cleanFileName(item),
                    displayName: cleanFileName(item),
                    fileName: item,
                    folder: relativePath,
                    path: `${relativePath}/${item}`,
                    src: encodeUrlPath(`${relativePath}/${item}`),
                    extension: ext
                });
            }
        }
    }
    
    // Ordenar alfabéticamente
    files.sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));
    
    return files;
}

/**
 * Escanea una carpeta RECURSIVAMENTE y devuelve todos los archivos de audio
 * incluyendo subcarpetas
 */
function scanFolderRecursive(fullPath, relativePath, isAbsolute = false, alias = null, basePath = null) {
    const items = fs.readdirSync(fullPath);
    let files = [];
    
    // Si no hay basePath, usar fullPath como base
    if (!basePath) basePath = fullPath;
    
    for (const item of items) {
        const itemPath = path.join(fullPath, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory()) {
            // Construir path relativo desde la carpeta base
            const itemRelativePath = path.relative(basePath, itemPath).replace(/\\/g, '/');
            const displayPath = relativePath ? `${relativePath}/${item}` : item;
            
            // Recursivamente escanear subcarpetas
            const subFiles = scanFolderRecursive(itemPath, displayPath, isAbsolute, alias, basePath);
            files = files.concat(subFiles);
        } else if (stat.isFile()) {
            const ext = path.extname(item).toLowerCase();
            if (SUPPORTED_FORMATS.includes(ext)) {
                // Path relativo desde la carpeta base configurada
                const relativeFromBase = path.relative(basePath, itemPath).replace(/\\/g, '/');
                
                files.push({
                    name: cleanFileName(item),
                    displayName: cleanFileName(item),
                    fileName: item,
                    folder: relativePath || path.basename(basePath),
                    path: `${relativePath || path.basename(basePath)}/${item}`,
                    src: encodeUrlPath(`/absolute-music/${alias}/${relativeFromBase}`),
                    extension: ext,
                    isFromServer: true,
                    isAbsolute: isAbsolute
                });
            }
        }
    }
    
    return files;
}

/**
 * Genera un hash simple para strings
 */
function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash;
}

/**
 * Escanea recursivamente la carpeta de música
 */
function scanMusicTree(fullPath, relativePath) {
    const items = fs.readdirSync(fullPath);
    const result = {
        folders: [],
        totalFiles: 0
    };
    
    for (const item of items) {
        const itemPath = path.join(fullPath, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory()) {
            const folderRelativePath = `${relativePath}/${item}`;
            const files = scanFolder(itemPath, folderRelativePath);
            
            if (files.length > 0) {
                result.folders.push({
                    name: item,
                    path: folderRelativePath,
                    fileCount: files.length,
                    files: files
                });
                result.totalFiles += files.length;
            }
            
            // Escanear subcarpetas
            const subTree = scanMusicTree(itemPath, folderRelativePath);
            result.folders.push(...subTree.folders);
            result.totalFiles += subTree.totalFiles;
        }
    }
    
    return result;
}

/**
 * Limpia el nombre del archivo para mostrar
 */
function cleanFileName(filename) {
    const idx = filename.lastIndexOf('.');
    let name = idx !== -1 ? filename.slice(0, idx) : filename;
    // Quitar números de track (01 -, 01., etc.)
    name = name.replace(/^\d{1,3}[\s._-]+/, '');
    return name.trim();
}

// Iniciar servidor
const server = app.listen(PORT, () => {
    console.log('');
    console.log('🎶 ═══════════════════════════════════════════');
    console.log('   BARDIC TUNES - Servidor de Música para Rol');
    console.log('═══════════════════════════════════════════════');
    console.log('');
    console.log(`   🌐 Abre en tu navegador: http://localhost:${server.address().port}`);
    console.log('');
    console.log('   📁 Coloca tu música en la carpeta "music/"');
    console.log('   📝 Configura las rutas en "config.js"');
    console.log('');
    console.log('   Presiona Ctrl+C para detener el servidor');
    console.log('═══════════════════════════════════════════════');
});
