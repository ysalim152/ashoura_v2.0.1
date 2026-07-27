import path from 'path';
import fs from 'fs';
import express from 'express';

/**
 * Sets up static file serving for the Express app
 * @param app Express application instance
 */
export function setupStaticServing(app: express.Application) {
  // Candidate directories where static assets might reside
  const candidateDirs = [
    path.join(process.cwd(), 'dist', 'public'),
    path.join(process.cwd(), 'dist'),
    path.join(process.cwd(), 'public'),
    path.join(process.cwd(), 'client', 'public'),
    path.join(process.cwd(), 'client'),
  ];

  const staticDir = candidateDirs.find(d => fs.existsSync(d)) || candidateDirs[candidateDirs.length - 1];

  app.use(express.static(staticDir));

  // For any non-API routes, serve the index.html file
  app.get('*', (req, res, next) => {
    // Skip API routes
    if (req.path.startsWith('/api/')) {
      return next();
    }

    const candidateIndexes = [
      path.join(staticDir, 'index.html'),
      path.join(process.cwd(), 'dist', 'public', 'index.html'),
      path.join(process.cwd(), 'dist', 'index.html'),
      path.join(process.cwd(), 'public', 'index.html'),
      path.join(process.cwd(), 'client', 'index.html'),
    ];

    const indexFile = candidateIndexes.find(f => fs.existsSync(f));

    if (indexFile) {
      res.sendFile(indexFile);
    } else {
      res.status(404).send('Application index file not found.');
    }
  });
}

