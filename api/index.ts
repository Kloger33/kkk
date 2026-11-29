import express from 'express';
import cors from 'cors';
import { ensureDatabase } from '../src/server/db/setup.js';
import { apiRouter, apiErrorHandler } from '../src/server/routes.js';

/**
 * The backend as one Express app. Vercel runs it as a serverless function for /api/*;
 * server.ts mounts the same app for local development.
 */
const app = express();

// Same-origin in production; other origins only if listed in ALLOWED_ORIGINS (comma-separated).
const allowed = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({ origin: allowed.length ? allowed : false }));
app.use(express.json({ limit: '200kb' }));

// Tables and starting data are ensured once per cold start (a single query when nothing changed).
app.use((_req, _res, next) => {
  ensureDatabase().then(() => next(), next);
});

app.use('/api', apiRouter);
app.use(apiErrorHandler);

export default app;
