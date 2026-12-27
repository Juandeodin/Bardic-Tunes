# 🎶 Bardic Tunes

<div align="center">
  <h3>Reproductor de música web para partidas de rol</h3>
  <p>Una aplicación minimalista con temática de fantasía oscura para gestionar la ambientación musical de tus sesiones de RPG</p>
</div>

---

## ✨ Características

- 🎵 **Reproducción local**: Carga carpetas de música desde tu ordenador
- 📂 **Explorador de archivos**: Navega por tu biblioteca con un árbol de carpetas expandible
- 🎛️ **Controles completos**: Play, pause, siguiente, anterior, búsqueda en la pista
- 🔀 **Modos de reproducción**: Manual, secuencial o aleatorio
- 🎚️ **Control de volumen**: Slider de volumen con botón de mute
- 🔁 **Modo loop**: Repite tu canción favorita indefinidamente
- 📋 **Playlist drag & drop**: Reordena canciones arrastrándolas
- 📝 **Descripción de cada playlist**: Escríbela junto a su nombre al seleccionarla
- ✏️ **Nombres editables**: Cambia el nombre de cada canción de la biblioteca con el botón ✏️ de su fila; el archivo no se toca
- 🖱️ **Menú con el clic derecho**: Reproduce, encola, renombra, describe, etiqueta o elimina una canción de la biblioteca; con varias seleccionadas, actúa sobre todas
- 🏷️ **Etiquetas de colores**: Clasifica y filtra las canciones; con ✎ cambias el nombre y el color de cada etiqueta, y arrastrándolas cambias su orden
- ⚔️ **Pasar canciones entre playlists**: Arrastra una canción (o varias seleccionadas) desde la biblioteca hasta otra playlist de la barra lateral para copiarla ahí; con **Shift** pulsado al soltar, se mueve
- 🎧 **Preescucha al importar**: Escucha una canción con el botón ▶️ del explorador antes de añadirla, con su propia barra de progreso y volumen (el reproductor principal se pausa y se reanuda solo)
- 💥 **Efectos de sonido**: Tablero de efectos (soundboard) para lanzar sonidos encima de la música, con bucles de ambiente y volumen por efecto
- 📡 **Salas**: Comparte un enlace y tus jugadores oyen a la vez que tú la música y los efectos, sin necesidad de cuenta
- ✨ **Contenido de ejemplo**: Un administrador puede publicar playlists etiquetadas y efectos ya ordenados para todos los usuarios
- ⚙️ **Persistencia**: Guarda tus preferencias (volumen, modo, etc.) automáticamente
- ⌨️ **Atajos de teclado**: Control rápido sin usar el ratón
- 🎨 **Tema fantasía oscura**: Interfaz inmersiva inspirada en ambientes medievales

---

## 🚀 Inicio Rápido

### Requisitos previos
- [Node.js](https://nodejs.org/) (v14 o superior)

### Instalación

1. **Clona el repositorio**
   ```bash
   git clone https://github.com/Juandeodin/ReproductorRol.git
   cd ReproductorRol
   ```

2. **Instala las dependencias**
   ```bash
   npm install
   ```

3. **Inicia el servidor**
   ```bash
   npm start
   ```

4. **Abre tu navegador**
   ```
   http://localhost:3000
   ```

---

## 📖 Uso

### Carga de música

Tienes tres opciones para cargar música:

1. **Botón "Cargar Carpeta"**: Selecciona una carpeta de tu ordenador
2. **Drag & Drop**: Arrastra archivos directamente a la ventana
3. **Pre-configuración**: Edita `config.js` para cargar carpetas automáticamente al iniciar

#### Configuración automática de carpetas

Edita el archivo [config.js](config.js) para que cargue tus carpetas favoritas:

```javascript
const MUSIC_CONFIG = {
    autoLoad: true,  // Carga automática al iniciar
    folders: [
        { 
            name: "Bandas Sonoras", 
            path: "music/soundtracks"
        },
        { 
            name: "Ambiente Medieval", 
            path: "music/medieval"
        }
    ]
};
```

### Efectos de sonido

Cambia entre canciones y efectos con el botón **💥 Efectos** (o la tecla <kbd>E</kbd>); la música y los efectos siguen sonando en ambas vistas. Para empezar, añade audios con **Añadir efectos** o soltándolos sobre el tablero. El tablero es común a todas tus playlists.

- **Clic**: lanza el efecto; varios clics se superponen
- **⋯**: cambia nombre, icono y volumen, activa el **bucle** o borra el efecto
- **Selección múltiple**: marca la casilla de cada efecto, o usa <kbd>Ctrl</kbd> + clic (añadir o quitar) y <kbd>Shift</kbd> + clic (rango). Con varios marcados puedes moverlos de carpeta o eliminarlos a la vez, y al arrastrar uno viajan todos. <kbd>Esc</kbd> quita la selección
- **Carpetas**: créalas con **+ Carpeta** y arrastra un efecto hasta su pestaña para guardarlo ahí (o hasta «Todos» para sacarlo). Con **＋** en la carpeta abierta creas una dentro. Al abrir una carpeta se ven también los efectos de sus subcarpetas, y al eliminarla los efectos se conservan
- **Subir carpeta**: sube una carpeta de tu ordenador y reproduce en el tablero su mismo árbol de subcarpetas (las que no contienen audios se omiten)
- **Efectos en bucle (∞)**: un clic los enciende y otro los apaga
- **⏹ Parar todo**: detiene todos los efectos sin tocar la música
- **Arrastrar**: reordena los botones

> Algunos MP3 dejan un pequeño silencio al repetirse. Para bucles limpios, usa OGG o WAV.

### Salas

Para que tus jugadores oigan en directo lo que pones:

1. Pulsa **📡 Sala** en la cabecera y luego **Abrir sala**
2. Copia el enlace y pásaselo
3. Ellos lo abren, escriben su nombre y pulsan **Entrar en la sala** (no necesitan cuenta)

- **El enlace es siempre el mismo**: pueden guardarlo y esperar dentro aunque la sala esté cerrada. Con **Generar un enlace nuevo** el anterior deja de funcionar y salen todos
- **Volumen**: cada oyente ajusta el suyo, de música y de efectos. Tus controles generales de volumen no les afectan; el volumen propio de cada efecto (⋯), sí
- **Qué ven**: el título de la canción y tu nombre, pero no la cola ni los efectos
- **Preescucha**: no se emite, pero la música se pausa también en la sala mientras preescuchas
- Solo emite una pestaña a la vez: si abres la sala en otra, la primera deja de emitir

> Cada oyente descarga el audio de tu servidor. Para jugar con gente de fuera de tu red, el servidor tiene que ser accesible desde internet, y conviene contar con suficiente velocidad de subida. Hasta 50 oyentes por sala.

> En iPhone y iPad el volumen se cambia con los botones del dispositivo: iOS no permite hacerlo desde una web. Safari tampoco reproduce todos los formatos; MP3 es el más seguro.

### Contenido de ejemplo

Un administrador puede ofrecer a todo el mundo playlists y efectos ya preparados:

1. **Registra** una cuenta dedicada para ello (se publica todo lo que contenga)
2. Arranca el servidor con esa cuenta en `ADMIN_USERS` (varias, separadas por coma) y un `JWT_SECRET` propio
3. Entra con ella, prepara playlists, etiquetas, descripciones y efectos, y pulsa **📜 Publicar ejemplo**

Las cuentas nuevas empiezan con una copia. Las que ya existían la añaden con **🎁 Añadir playlists y efectos de ejemplo**, que incorpora lo que falte y también sirve para recuperar playlists y efectos borrados. Cada copia es del usuario: puede cambiarla sin afectar a nadie, y volver a publicar no la modifica por sí solo.

Si el administrador añade o quita canciones de una playlist y vuelve a publicar, el mismo botón actualiza las copias existentes. Se respetan las canciones propias del usuario, las que haya quitado, su orden, sus descripciones y sus etiquetas. Los demás cambios (nombre, descripciones o etiquetas de canciones que ya estaban, y efectos) no se trasladan: para recibirlos, elimina tu copia y vuelve a añadir el ejemplo.

> ⚠️ Registra la cuenta **antes** de ponerla en `ADMIN_USERS`: quien registre ese nombre será administrador. No uses el `JWT_SECRET` de muestra, porque permitiría falsificar su sesión.

### Atajos de teclado

| Tecla | Acción |
|-------|--------|
| <kbd>Espacio</kbd> | Play / Pause |
| <kbd>←</kbd> | Retroceder 5 segundos |
| <kbd>→</kbd> | Avanzar 5 segundos |
| <kbd>↑</kbd> | Subir volumen 10% |
| <kbd>↓</kbd> | Bajar volumen 10% |
| <kbd>M</kbd> | Silenciar / Desilenciar |
| <kbd>N</kbd> | Siguiente canción |
| <kbd>P</kbd> | Anterior canción |
| <kbd>E</kbd> | Cambiar entre canciones y efectos |

### Modos de reproducción

- **🎯 Manual**: Solo reproduce la canción seleccionada, no avanza automáticamente
- **📜 Secuencial**: Reproduce las canciones en orden, una tras otra
- **🔀 Aleatorio**: Reproduce las canciones en orden aleatorio

---

## 🛠️ Tecnologías

- **HTML5** - Estructura semántica
- **CSS3** - Estilos con variables CSS, Flexbox y Grid
- **JavaScript Vanilla** - Sin frameworks, usando clases ES6+
- **HTML5 Audio API** - Para la reproducción de audio
- **localStorage** - Persistencia de configuraciones
- **Node.js + Express** - Servidor web local

---

## 📁 Estructura del Proyecto

```
ReproductorRol/
├── index.html              # Página principal
├── sala.html               # Página de los oyentes de una sala
├── config.js               # Configuración de carpetas
├── server.js               # Servidor Express
├── CONTEXT.md              # Documentación técnica completa
├── .github/
│   └── copilot-instructions.md
├── css/
│   └── styles.css          # Estilos tema fantasía oscura
├── tests/                  # Tests automáticos (ver tests/README.md)
├── js/
│   ├── app.js              # Controlador principal
│   ├── player.js           # Clase AudioPlayer
│   ├── playlist.js         # Clase Playlist
│   ├── soundboard.js       # Clase Soundboard (efectos de sonido)
│   ├── roomHost.js         # Clase RoomHost (sala: quien dirige)
│   ├── roomListener.js     # Clase RoomListener (sala: oyente)
│   ├── sala.js             # Controlador de sala.html
│   ├── fileExplorer.js     # Clase FileExplorer
│   └── configManager.js    # Clase ConfigManager
└── music/                  # Carpeta para tu música
```

---

## 🧪 Tests

```bash
npm test                  # servidor y lógica
npx playwright install chromium   # solo la primera vez
npm run test:navegador    # la app en un navegador real
```

Cómo escribir uno nuevo: [tests/README.md](tests/README.md). La imagen de Docker solo se publica si pasan todos.

---

## 🎨 Tema Visual

Interfaz inspirada en la fantasía medieval oscura:

- **Paleta de colores**: Tonos oscuros con acentos dorados
- **Tipografía**: Cinzel para títulos (estilo medieval)
- **Iconos personalizados**: Botones con símbolos temáticos
- **Animaciones sutiles**: Transiciones suaves para una experiencia inmersiva

---

## 🎯 Formatos soportados

- MP3 (`.mp3`)
- OGG (`.ogg`)
- WAV (`.wav`)
- FLAC (`.flac`)
- AAC (`.aac`, `.m4a`)
- WebM Audio (`.webm`)

---

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:

1. Haz un fork del proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Añade un test de lo que cambies y comprueba que pasan todos (`npm run test:todo`)
5. Push a la rama (`git push origin feature/AmazingFeature`)
6. Abre un Pull Request

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Consulta el archivo `LICENSE` para más detalles.

---

## 👤 Autor

**Juandeodin**
- GitHub: [@Juandeodin](https://github.com/Juandeodin)

---

<div align="center">
  <p>Hecho con ❤️ para jugadores de rol</p>
  <p>🎲 ¡Que la música acompañe tus aventuras! 🎲</p>
</div>
