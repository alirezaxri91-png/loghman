import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { SURAH_AUDIO_URL } from './src/data/surahLuqman.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const BUNDLED_AUDIO_PATH = path.resolve(__dirname, 'public/audio/surah-luqman.mp3');
  const AUDIO_CACHE_PATH = '/tmp/surah_luqman_audio.mp3';
  const UUPLOAD_VIEW_URL = 'https://uupload.ir/view/downloadfile_kl8vg.mp3';
  let cachedUuploadUrl: string | null = null;
  let warmingPromise: Promise<void> | null = null;

  function getLocalAudioPath(): string | null {
    if (fs.existsSync(BUNDLED_AUDIO_PATH) && fs.statSync(BUNDLED_AUDIO_PATH).size > 7000000) {
      return BUNDLED_AUDIO_PATH;
    }
    if (fs.existsSync(AUDIO_CACHE_PATH) && fs.statSync(AUDIO_CACHE_PATH).size > 7000000) {
      return AUDIO_CACHE_PATH;
    }
    return null;
  }

  async function resolveFreshAudioUrl(): Promise<string> {
    try {
      const viewRes = await fetch(UUPLOAD_VIEW_URL, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        },
      });
      if (viewRes.ok) {
        const html = await viewRes.text();
        const match = /https:\/\/s\d+\.uupload\.ir\/filelink\/[^"'\s]+\/downloadfile_kl8vg\.mp3/i.exec(
          html,
        );
        if (match && match[0]) {
          cachedUuploadUrl = match[0];
          return match[0];
        }
      }
    } catch {
      // ignore and fall back
    }
    return cachedUuploadUrl || SURAH_AUDIO_URL;
  }

  async function fetchUpstreamAudio(rangeHeader?: string): Promise<Response | null> {
    let targetUrl = cachedUuploadUrl || (await resolveFreshAudioUrl());

    for (let attempt = 0; attempt < 2; attempt++) {
      const headers: Record<string, string> = {
        Referer: 'https://uupload.ir/',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      };
      if (rangeHeader) headers.Range = rangeHeader;

      const upstream = await fetch(targetUrl, {
        method: 'GET',
        headers,
        redirect: 'manual',
      });

      const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
      const isRedirect = upstream.status >= 300 && upstream.status < 400;
      const isHtml = contentType.includes('text/html');

      if (!isRedirect && !isHtml && (upstream.ok || upstream.status === 206)) {
        return upstream;
      }

      await upstream.body?.cancel().catch(() => {});
      targetUrl = await resolveFreshAudioUrl();
    }

    return null;
  }

  function warmAudioCache(): Promise<void> {
    if (getLocalAudioPath()) {
      return Promise.resolve();
    }
    if (warmingPromise) return warmingPromise;
    warmingPromise = (async () => {
      try {
        const upstream = await fetchUpstreamAudio();
        if (!upstream || !upstream.body) return;
        const partPath = `${AUDIO_CACHE_PATH}.part`;
        const arrayBuf = await upstream.arrayBuffer();
        const buf = Buffer.from(arrayBuf);
        const isId3 = buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
        const isMpegSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
        if (buf.length > 7000000 && (isId3 || isMpegSync)) {
          fs.writeFileSync(partPath, buf);
          fs.renameSync(partPath, AUDIO_CACHE_PATH);
        }
      } catch {
        // ignore background cache error
      } finally {
        warmingPromise = null;
      }
    })();
    return warmingPromise;
  }

  app.head('/api/audio', (_req, res) => {
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    const localPath = getLocalAudioPath();
    if (localPath) {
      res.setHeader('Content-Length', String(fs.statSync(localPath).size));
    }
    res.status(200).end();
  });

  app.get('/api/audio', async (req, res) => {
    try {
      const localPath = getLocalAudioPath();
      if (localPath) {
        const total = fs.statSync(localPath).size;
        const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : '';
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Cache-Control', 'public, max-age=86400');

        if (rangeHeader) {
          const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
          if (match) {
            const start = match[1] ? Number(match[1]) : 0;
            const end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
            if (start >= 0 && start <= end && start < total) {
              res.status(206);
              res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
              res.setHeader('Content-Length', String(end - start + 1));
              fs.createReadStream(localPath, { start, end }).pipe(res);
              return;
            }
          }
        }

        res.status(200);
        res.setHeader('Content-Length', String(total));
        fs.createReadStream(localPath).pipe(res);
        return;
      }

      void warmAudioCache();

      const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : undefined;
      const upstream = await fetchUpstreamAudio(rangeHeader);
      if (!upstream || !upstream.body) {
        res.status(502).json({ error: 'Audio stream unavailable' });
        return;
      }

      res.status(upstream.status);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=3600');

      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);

      const nodeStream = Readable.fromWeb(
        upstream.body as unknown as Parameters<typeof Readable.fromWeb>[0],
      );
      req.on('close', () => {
        nodeStream.destroy();
      });
      nodeStream.pipe(res);
    } catch {
      if (!res.headersSent) {
        res.status(502).json({ error: 'Audio proxy error' });
      }
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

void createServer();
