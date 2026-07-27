import express from 'express';
import dotenv from 'dotenv';
import { setupStaticServing } from './static-serve.js';
import { setupRoutes } from './routes.js';
import { startOverduePaymentCronJob } from './overdue-payment-job.js';

dotenv.config();

const app = express();

// Body parsing middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Setup API routes
setupRoutes(app);

// Export a function to start the server
export async function startServer(port?: number | string) {
  try {
    const serverPort = Number(port || process.env.PORT || 3000);
    const isProd = process.env.NODE_ENV === 'production';

    if (isProd) {
      setupStaticServing(app);
    } else {
      try {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
          server: { middlewareMode: true },
          appType: 'spa',
          configFile: './vite.config.js',
        });
        app.use(vite.middlewares);
      } catch (e) {
        console.warn('Could not start Vite middleware, falling back to static serving:', e);
        setupStaticServing(app);
      }
    }

    const server = app.listen(serverPort, '0.0.0.0', () => {
      console.log(`Server running on http://0.0.0.0:${serverPort} (${isProd ? 'production' : 'development'})`);
      // Initialize background job for checking overdue pending payments
      startOverduePaymentCronJob();
    });

    return server;
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

// Start the server directly if this is the main module
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('index.js') || process.argv[1]?.endsWith('index.ts')) {
  console.log('Starting server...');
  startServer();
}

