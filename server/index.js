import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { app } from './app.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

app.use(express.static(path.join(root, 'dist')));
app.get('/{*path}', (req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Endpoint not found' });
  res.sendFile(path.join(root, 'dist', 'index.html'), err => { if (err) next(); });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Haven Estates API (Neon PostgreSQL) listening on port ${port}`));
