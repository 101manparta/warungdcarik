import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import dotenv from 'dotenv';

dotenv.config();

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
if (!fs.existsSync(configPath)) {
  console.error('Error: File firebase-applet-config.json tidak ditemukan di root project.');
  process.exit(1);
}
const firebaseConfig: FirebaseAppletConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const BOOTSTRAPPED_ADMIN_EMAIL = 'manparta0101@gmail.com';
const ALLOWED_ADMIN_EMAILS = new Set(
  [
    BOOTSTRAPPED_ADMIN_EMAIL,
    ...(process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',').map((s) => s.trim().toLowerCase()) : []),
  ].filter(Boolean)
);

interface JwkCache {
  keys: Map<string, crypto.KeyObject>;
  expiresAt: number;
}

let jwkCache: JwkCache = { keys: new Map(), expiresAt: 0 };

async function getGooglePublicKeys(): Promise<Map<string, crypto.KeyObject>> {
  const now = Date.now();
  if (jwkCache.keys.size > 0 && now < jwkCache.expiresAt) {
    return jwkCache.keys;
  }
  const resp = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  if (!resp.ok) {
    throw new Error('Gagal mengambil kunci publik verifikasi Firebase Auth.');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  const body = (await resp.json()) as { keys?: Array<Record<string, unknown>> };
  const keyMap = new Map<string, crypto.KeyObject>();
  for (const jwk of body.keys || []) {
    if (typeof jwk.kid === 'string') {
      const keyObj = crypto.createPublicKey({ key: jwk as crypto.JsonWebKey, format: 'jwk' });
      keyMap.set(jwk.kid, keyObj);
    }
  }
  jwkCache = { keys: keyMap, expiresAt: now + maxAgeMs };
  return keyMap;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseBearerToken(authHeader: string | undefined): Promise<VerifiedFirebaseUser> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Token otorisasi tidak ditemukan.');
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Format token tidak valid.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8')) as { alg?: string; kid?: string };
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Algoritma token tidak didukung.');
  }

  const keys = await getGooglePublicKeys();
  const publicKey = keys.get(header.kid);
  if (!publicKey) {
    throw new Error('Kunci verifikasi token tidak ditemukan.');
  }

  const signedContent = Buffer.from(`${headerB64}.${payloadB64}`);
  const signature = Buffer.from(signatureB64, 'base64url');
  const isSignatureValid = crypto.verify('RSA-SHA256', signedContent, publicKey, signature);
  if (!isSignatureValid) {
    throw new Error('Tanda tangan token tidak valid.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== firebaseConfig.projectId) {
    throw new Error('Audience token tidak sesuai.');
  }
  if (payload.iss !== `https://securetoken.google.com/${firebaseConfig.projectId}`) {
    throw new Error('Issuer token tidak sesuai.');
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Subjek pengguna tidak valid.');
  }
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Sesi login telah berakhir. Silakan login kembali.');
  }
  if (!payload.iat || payload.iat > nowSec + 120) {
    throw new Error('Waktu penerbitan token tidak valid.');
  }
  if (!payload.email || payload.email_verified !== true) {
    throw new Error('Email akun admin harus terverifikasi.');
  }

  return {
    uid: payload.sub,
    email: payload.email.toLowerCase(),
    emailVerified: true,
  };
}

async function isAuthorizedAdmin(user: VerifiedFirebaseUser, rawToken: string): Promise<boolean> {
  if (ALLOWED_ADMIN_EMAILS.has(user.email)) {
    return true;
  }
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(user.uid)}`;
  try {
    const resp = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${rawToken}` },
    });
    return resp.ok;
  } catch {
    return false;
  }
}

function detectImageType(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '30d',
      fallthrough: false,
    })
  );

  app.post(
    '/api/upload',
    express.raw({
      type: ['image/jpeg', 'image/png', 'image/webp'],
      limit: '3mb',
    }),
    async (req, res) => {
      try {
        const authHeader = req.headers.authorization;
        const user = await verifyFirebaseBearerToken(authHeader);
        const rawToken = authHeader!.slice('Bearer '.length).trim();
        const isAdmin = await isAuthorizedAdmin(user, rawToken);
        if (!isAdmin) {
          res.status(403).json({ error: 'Akses ditolak. Hanya admin yang dapat mengunggah gambar.' });
          return;
        }

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: 'File gambar tidak ditemukan atau format tidak didukung.' });
          return;
        }

        if (req.body.length > 3 * 1024 * 1024) {
          res.status(413).json({ error: 'Ukuran file melebihi batas maksimal 3 MB.' });
          return;
        }

        const detected = detectImageType(req.body);
        if (!detected) {
          res.status(400).json({ error: 'Isi file bukan gambar JPG, PNG, atau WebP yang valid.' });
          return;
        }

        const filename = `${crypto.randomUUID()}.${detected.ext}`;
        const targetPath = path.resolve(UPLOADS_DIR, filename);
        if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Nama file tidak valid.' });
          return;
        }

        fs.writeFileSync(targetPath, req.body);
        res.status(201).json({
          url: `/uploads/${filename}`,
          mimeType: detected.mime,
          size: req.body.length,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal mengunggah gambar.';
        res.status(401).json({ error: message });
      }
    }
  );

  app.delete('/api/upload/:filename', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const user = await verifyFirebaseBearerToken(authHeader);
      const rawToken = authHeader!.slice('Bearer '.length).trim();
      const isAdmin = await isAuthorizedAdmin(user, rawToken);
      if (!isAdmin) {
        res.status(403).json({ error: 'Akses ditolak.' });
        return;
      }

      const filename = req.params.filename;
      if (!/^[0-9a-f\-]+\.(jpg|jpeg|png|webp)$/i.test(filename)) {
        res.status(400).json({ error: 'Nama file tidak valid.' });
        return;
      }

      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Path tidak diizinkan.' });
        return;
      }

      if (fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
      res.json({ ok: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghapus gambar.';
      res.status(401).json({ error: message });
    }
  });

  const ALLOWED_TIKTOK_HOSTS = new Set([
    'www.tiktok.com',
    'tiktok.com',
    'm.tiktok.com',
    'vt.tiktok.com',
    'vm.tiktok.com',
  ]);

  function parseSafeTikTokUrl(rawUrl: string): URL | null {
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== 'https:') return null;
      if (parsed.username || parsed.password || parsed.port) return null;
      if (!ALLOWED_TIKTOK_HOSTS.has(parsed.hostname.toLowerCase())) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  async function resolveTikTokCanonicalUrl(initialUrl: URL): Promise<URL> {
    let current = initialUrl;
    if (current.hostname.toLowerCase() !== 'vt.tiktok.com' && current.hostname.toLowerCase() !== 'vm.tiktok.com') {
      return current;
    }
    for (let hop = 0; hop < 3; hop += 1) {
      const resp = await fetch(current.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(6000),
      });
      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get('location');
        if (!loc) break;
        const resolved = parseSafeTikTokUrl(new URL(loc, current).toString());
        if (!resolved) {
          throw new Error('Redirect link TikTok mengarah ke domain yang tidak diizinkan.');
        }
        current = resolved;
        if (current.hostname.toLowerCase() === 'www.tiktok.com' || current.hostname.toLowerCase() === 'tiktok.com') {
          break;
        }
      } else {
        break;
      }
    }
    return current;
  }

  app.post('/api/tiktok-oembed', express.json({ limit: '16kb' }), async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const user = await verifyFirebaseBearerToken(authHeader);
      const rawToken = authHeader!.slice('Bearer '.length).trim();
      const isAdmin = await isAuthorizedAdmin(user, rawToken);
      if (!isAdmin) {
        res.status(403).json({ error: 'Akses ditolak. Hanya admin yang dapat mengambil info TikTok.' });
        return;
      }

      const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
      const initialParsed = parseSafeTikTokUrl(rawUrl);
      if (!initialParsed) {
        res.status(400).json({
          error: 'Link TikTok tidak valid. Gunakan link https://www.tiktok.com/... atau https://vt.tiktok.com/...',
        });
        return;
      }

      const canonicalParsed = await resolveTikTokCanonicalUrl(initialParsed);
      const canonicalUrl = `${canonicalParsed.origin}${canonicalParsed.pathname}`;
      const oembedEndpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(canonicalUrl)}`;
      const oembedResp = await fetch(oembedEndpoint, {
        signal: AbortSignal.timeout(8000),
      });

      const directMatch = canonicalUrl.match(/\/video\/(\d{5,30})/);
      let videoId = directMatch ? directMatch[1] : '';

      if (!oembedResp.ok) {
        res.status(200).json({
          canonicalUrl,
          videoId,
          title: '',
          authorName: '',
          thumbnailUrl: '',
          partial: true,
        });
        return;
      }

      const data = (await oembedResp.json()) as {
        title?: unknown;
        author_name?: unknown;
        author_unique_id?: unknown;
        thumbnail_url?: unknown;
        embed_product_id?: unknown;
        html?: unknown;
      };

      if (!videoId && typeof data.embed_product_id === 'string' && /^\d{5,30}$/.test(data.embed_product_id)) {
        videoId = data.embed_product_id;
      }
      if (!videoId && typeof data.html === 'string') {
        const htmlMatch = data.html.match(/data-video-id="(\d{5,30})"/);
        if (htmlMatch) videoId = htmlMatch[1];
      }

      const title = typeof data.title === 'string' ? data.title.replace(/[<>]/g, '').trim().slice(0, 160) : '';
      const rawAuthor =
        typeof data.author_unique_id === 'string' && data.author_unique_id.trim()
          ? `@${data.author_unique_id.trim().replace(/^@/, '')}`
          : typeof data.author_name === 'string'
            ? data.author_name.trim()
            : '';
      const authorName = rawAuthor.replace(/[<>]/g, '').slice(0, 100);
      const thumbnailUrl =
        typeof data.thumbnail_url === 'string' && data.thumbnail_url.startsWith('https://')
          ? data.thumbnail_url.slice(0, 800)
          : '';

      res.json({
        canonicalUrl,
        videoId,
        title,
        authorName,
        thumbnailUrl,
        partial: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mengambil metadata video TikTok.';
      res.status(400).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Warung D'carik Soeper server running at http://localhost:${PORT} (network: http://0.0.0.0:${PORT})`);
  });
}

startServer();
