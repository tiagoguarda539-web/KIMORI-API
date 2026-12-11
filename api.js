const express = require('express');
const { execFile } = require('child_process');
const { promisify } = require('util');
const path = require('path');
const crypto = require('crypto');

const exec = promisify(execFile);
const app = express();
const pasta = path.join(__dirname, 'downloads');

app.get('/youtube/play', async (req, res) => {
  const query = (req.query.query || '').trim();

  if (!query) {
    return res.status(400).json({ status: false, erro: 'Informe uma música.' });
  }

  try {
    const busca = `ytsearch1:${query}`;

    const { stdout } = await exec('yt-dlp', [
      '--js-runtimes', 'node',
      '--dump-single-json',
      '--no-download',
      '--no-warnings',
      busca
    ], { maxBuffer: 10 * 1024 * 1024 });

    const dados = JSON.parse(stdout);
    const musica = dados.entries ? dados.entries[0] : dados;

    if (!musica) throw new Error('Música não encontrada.');

    const id = crypto.randomUUID();
    const arquivo = path.join(pasta, `${id}.%(ext)s`);

    await exec('yt-dlp', [
      '--js-runtimes', 'node',
      '-x',
      '--audio-format', 'mp3',
      '--no-playlist',
      '-o', arquivo,
      musica.webpage_url
    ], { maxBuffer: 10 * 1024 * 1024 });

    res.json({
      status: true,
      titulo: musica.title,
      tempo: musica.duration_string,
      descricao: musica.description,
      imagem: musica.thumbnail,
      audio: `${req.protocol}://${req.get('host')}/audio/${id}.mp3`
    });
  } catch (erro) {
    res.status(500).json({ status: false, erro: erro.message });
  }
});

app.get('/audio/:arquivo', (req, res) => {
  const nome = req.params.arquivo;

  if (!/^[a-f0-9-]+\.mp3$/i.test(nome)) {
    return res.sendStatus(400);
  }

  res.sendFile(path.join(pasta, nome));
});

app.listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('KIMORI API rodando na porta 3000');
});
