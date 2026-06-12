import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { registerApi, ensureReady, errorHandler } from './api-app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function main() {
  if (isProd && !process.env.JWT_SECRET) {
    console.warn('\n  ⚠  JWT_SECRET is not set — using an insecure default. Set JWT_SECRET before going live.\n');
  }

  const app = express();
  registerApi(app);          // mounts JSON parser, readiness gate, and all /api routes
  await ensureReady();        // initialise schema + seed up front for local dev

  if (isProd) {
    const dist = path.join(root, 'dist');
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      try {
        let html = fs.readFileSync(path.join(root, 'index.html'), 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  }

  app.use(errorHandler);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n  Scholar SMS running → http://localhost:${PORT}`);
    console.log(`  Mode: ${isProd ? 'production' : 'development'}\n`);
    console.log('  Demo logins:');
    console.log('    admin@scholar.edu   / admin123');
    console.log('    teacher@scholar.edu / teacher123');
    console.log('    student@scholar.edu / student123');
    console.log('    parent@scholar.edu  / parent123\n');
  });
}

main();
