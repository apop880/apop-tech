import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import {
  addTag,
  deletePost,
  ensureCoverAsset,
  getPaths,
  getPost,
  listMedia,
  listPosts,
  readTags,
  savePost,
  saveUploadedImage,
} from './storage.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '../..');
const studioDir = __dirname;
const port = Number(process.env.STUDIO_PORT || 4322);
const noOpen = process.argv.includes('--no-open') || process.env.STUDIO_NO_OPEN === '1';

const MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(body);
}

async function readJsonBody(req, maxBytes = 25 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('Request payload too large.');
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text) return {};
  return JSON.parse(text);
}

function serveStaticFile(res, filePath) {
  if (!existsSync(filePath)) return false;
  const ext = extname(filePath).toLowerCase();
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.end(readFileSync(filePath));
  return true;
}

function studioApiPlugin() {
  const paths = getPaths(rootDir);

  return {
    name: 'apop-writing-studio-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://127.0.0.1');
        const pathname = url.pathname;

        // Serve public/uploads and public/images so relative image URLs render live in the editor
        if (req.method === 'GET' && (pathname.startsWith('/uploads/') || pathname.startsWith('/images/'))) {
          const decoded = decodeURIComponent(pathname.slice(1));
          const full = resolve(rootDir, 'public', decoded);
          if (full.startsWith(resolve(rootDir, 'public') + '/') && serveStaticFile(res, full)) {
            return;
          }
          res.statusCode = 404;
          res.end('Not found');
          return;
        }

        // Serve local cover assets if referenced via /_assets/<file>
        if (req.method === 'GET' && pathname.startsWith('/_assets/')) {
          const decoded = decodeURIComponent(pathname.slice('/_assets/'.length));
          const full = resolve(paths.assetsDir, decoded);
          if (full.startsWith(resolve(paths.assetsDir) + '/') && serveStaticFile(res, full)) {
            return;
          }
          res.statusCode = 404;
          res.end('Not found');
          return;
        }

        if (!pathname.startsWith('/api/')) {
          next();
          return;
        }

        try {
          if (pathname === '/api/posts' && req.method === 'GET') {
            sendJson(res, 200, { posts: listPosts(rootDir) });
            return;
          }

          if (pathname === '/api/posts' && req.method === 'POST') {
            const payload = await readJsonBody(req);
            const saved = savePost(rootDir, payload);
            sendJson(res, 200, { saved });
            return;
          }

          const postMatch = pathname.match(/^\/api\/posts\/([^/]+)$/);
          if (postMatch) {
            const slug = decodeURIComponent(postMatch[1]);
            if (req.method === 'GET') {
              const post = getPost(rootDir, slug);
              if (!post) {
                sendJson(res, 404, { error: `Post "${slug}" not found.` });
                return;
              }
              sendJson(res, 200, { post });
              return;
            }
            if (req.method === 'DELETE') {
              const result = deletePost(rootDir, slug);
              sendJson(res, 200, result);
              return;
            }
          }

          if (pathname === '/api/tags' && req.method === 'GET') {
            sendJson(res, 200, { tags: readTags(rootDir) });
            return;
          }

          if (pathname === '/api/tags' && req.method === 'POST') {
            const payload = await readJsonBody(req);
            const tag = addTag(rootDir, payload.name);
            sendJson(res, 200, { tag, tags: readTags(rootDir) });
            return;
          }

          if (pathname === '/api/media' && req.method === 'GET') {
            sendJson(res, 200, { media: listMedia(rootDir) });
            return;
          }

          if (pathname === '/api/upload' && req.method === 'POST') {
            const payload = await readJsonBody(req);
            const uploaded = saveUploadedImage(rootDir, payload);
            sendJson(res, 200, { uploaded });
            return;
          }

          if (pathname === '/api/cover/use-existing' && req.method === 'POST') {
            const payload = await readJsonBody(req);
            const cover = ensureCoverAsset(rootDir, payload.url);
            sendJson(res, 200, { cover });
            return;
          }

          sendJson(res, 404, { error: `Unknown API route: ${req.method} ${pathname}` });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unexpected server error.';
          sendJson(res, 400, { error: message });
        }
      });
    },
  };
}

function openBrowser(targetUrl) {
  try {
    const cmd = process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'cmd'
        : 'xdg-open';
    const args = process.platform === 'win32' ? ['/c', 'start', '', targetUrl] : [targetUrl];
    const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
    child.unref();
  } catch {
    // Non-fatal if browser launch isn't available (e.g. headless/SSH)
  }
}

const server = await createServer({
  root: studioDir,
  configFile: false,
  publicDir: false,
  server: {
    host: '127.0.0.1',
    port,
    strictPort: false,
    fs: {
      allow: [rootDir],
    },
  },
  optimizeDeps: {
    include: [
      '@tiptap/core',
      '@tiptap/pm/state',
      '@tiptap/pm/view',
      '@tiptap/pm/model',
      '@tiptap/starter-kit',
      '@tiptap/extension-link',
      '@tiptap/extension-image',
      '@tiptap/extension-placeholder',
      '@tiptap/markdown',
    ],
  },
  plugins: [studioApiPlugin()],
  logLevel: 'warn',
});

await server.listen();
const address = server.httpServer?.address();
const actualPort = typeof address === 'object' && address ? address.port : port;
const studioUrl = `http://127.0.0.1:${actualPort}/`;

console.log(`\n  apop.tech Writing Studio`);
console.log(`  Local editor: ${studioUrl}`);
console.log(`  Posts folder: src/content/blog/`);
console.log(`  Press Ctrl+C to stop.\n`);

if (!noOpen) {
  openBrowser(studioUrl);
}
