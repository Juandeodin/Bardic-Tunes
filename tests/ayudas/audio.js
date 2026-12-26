/** Genera un WAV de silencio válido, para no guardar audios en el repositorio. */
function crearWav(segundos = 1) {
    const frecuencia = 8000;
    const muestras   = Math.round(frecuencia * segundos);
    const wav        = Buffer.alloc(44 + muestras, 128);   // 128 = silencio en 8 bits
    wav.write('RIFF', 0);
    wav.writeUInt32LE(36 + muestras, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);            // PCM
    wav.writeUInt16LE(1, 22);            // mono
    wav.writeUInt32LE(frecuencia, 24);
    wav.writeUInt32LE(frecuencia, 28);
    wav.writeUInt16LE(1, 32);
    wav.writeUInt16LE(8, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(muestras, 40);
    return wav;
}

module.exports = { crearWav };
