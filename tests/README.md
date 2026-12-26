# Tests

```bash
npm test                  # API + lógica (unos segundos, sin navegador)
npm run test:navegador    # la app en un Chromium real
npm run test:todo         # todo; es lo que ejecuta GitHub antes de publicar la imagen
```

La primera vez: `npm install` y `npx playwright install chromium`.

Los tests arrancan su propio servidor con datos temporales: no hace falta tener la app en marcha y nunca tocan `data/`.

## ¿Dónde pongo un test nuevo?

| Has cambiado... | Carpeta | Nombre |
|---|---|---|
| `server.js` | `tests/api/` | `algo.test.js` |
| Una clase de `js/` (sin interfaz) | `tests/logica/` | `algo.test.js` |
| `app.js`, `fileExplorer.js`, `tutorial.js`, `index.html` | `tests/navegador/` | `algo.spec.js` |

Si dudas, elige el primero de la lista que sirva: son más rápidos y fáciles de depurar.
Copia el ejemplo de abajo (o añade un `test(...)` a un fichero que ya exista) y se ejecutará solo, sin registrarlo en ningún sitio.

**Al corregir un fallo**, escribe primero el test y comprueba que falla; luego arréglalo.

## Ejemplo: API

```js
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { arrancarServidor } = require('../ayudas/servidor');

let servidor;
before(async () => { servidor = await arrancarServidor(); });
after(() => servidor.parar());

test('una canción subida aparece en la lista', async () => {
    const usuario = await servidor.registrar('Volo');      // cada test, su usuario
    await usuario.subir('tema.wav');
    const r = await usuario.get('/api/my-uploads');        // { status, datos }
    assert.equal(r.status, 200);
    assert.equal(r.datos.files.length, 1);
});
```

- Con sesión: `usuario.get / put / post / borrar / subir`. Sin sesión: `servidor.pedir('GET', ruta)`.
- `arrancarServidor({ admins: ['Admin'], carpetas: ['/ruta'] })` equivale a `ADMIN_USERS` y `MUSIC_FOLDERS`.

## Ejemplo: lógica

```js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { cargarClase } = require('../ayudas/navegador-falso');

test('recuerda el modo de reproducción', () => {
    const { Playlist, entorno } = cargarClase('playlist.js', 'Playlist');
    new Playlist().setMode('shuffle');
    assert.equal(entorno.localStorage.getItem('bardicTunes_playbackMode'), 'shuffle');
});
```

`entorno` da acceso a lo que normalmente pone el navegador: `localStorage`, `peticiones` (llamadas a `fetch`), `responder` (qué contesta el servidor), `audios` y `reloj`. Está explicado en `ayudas/navegador-falso.js`.

## Ejemplo: navegador

```js
const { test, expect, playlist } = require('../ayudas/app');

test('buscar filtra las canciones', async ({ page, abrirApp }) => {
    await abrirApp({ campaigns: [playlist('Taberna', ['Batalla', 'Bosque'])] });
    await page.fill('#search-input', 'bos');
    await expect(page.locator('.song-name')).toHaveText(['Bosque']);
});
```

- `abrirApp(datos)` entra con la sesión iniciada y esos datos guardados. Para probar el login, usa solo `page`.
- `usuario` es un cliente de la API con la misma sesión: sirve para comprobar qué se guardó.
- El guardado va en segundo plano: compruébalo con `expect.poll(...)`, no leyendo una sola vez.
- El test falla solo si la página lanza un error de JavaScript.

## Ejecutar solo una parte

```bash
node --test tests/api/subidas.test.js
node --test --test-name-pattern="aleatorio"
npx playwright test efectos
npx playwright test efectos --headed      # viendo el navegador
npx playwright test --ui                  # paso a paso
```

Si falla un test de navegador, la salida indica cómo abrir su traza (`npx playwright show-trace ...`), con capturas de cada paso.
