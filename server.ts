import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { config } from './backend/config.js';
import { closeDb } from './backend/database.js';
import { mountApiErrorHandler, mountApiRoutes } from './backend/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveServerPort() {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--port' && args[i + 1]) {
      const parsed = Number.parseInt(args[i + 1], 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    if (args[i].startsWith('--port=')) {
      const parsed = Number.parseInt(args[i].slice(7), 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  const appPort = Number.parseInt(process.env.APP_PORT || '', 10);
  if (Number.isFinite(appPort) && appPort > 0) return appPort;
  return 3000;
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const port = resolveServerPort();

  // Mount existing BriefReady backend API routes (same-origin /api/*)
  mountApiRoutes(app);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((req, res, next) => {
        if (req.path.startsWith('/api')) return next();
        return res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  mountApiErrorHandler(app);

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(
      `BriefReady full-stack server listening on http://localhost:${port} (mode: ${
        isProd ? 'production' : 'development'
      }, SMTP: ${config.isSmtpConfigured() ? 'configured' : 'unconfigured'}, AI: ${
        config.isGeminiConfigured() ? 'configured' : 'unconfigured'
      })`,
    );
  });

  const shutdown = () => {
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start BriefReady server:', err);
  process.exit(1);
});
