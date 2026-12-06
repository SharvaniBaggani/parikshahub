import express, { type Router } from 'express';
import cors from 'cors';
import type { Server } from 'node:http';

export interface HttpServiceHealth {
  router: Router;
  shutdown(): Promise<void>;
}

export interface HttpServiceOptions {
  serviceName: string;
  port: number;
  createHealth(): Promise<HttpServiceHealth>;
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
    server.closeIdleConnections();
  });
}

export async function startHttpService(
  options: HttpServiceOptions,
): Promise<void> {
  if (
    !Number.isInteger(options.port) ||
    options.port < 1 ||
    options.port > 65535
  ) {
    throw new Error(`Invalid port: ${options.port}`);
  }

  const health = await options.createHealth();
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(health.router);

  app.use((_req, res) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: 'Route not found',
    });
  });

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(`[${options.serviceName}] Request failed`, error);
    if (res.headersSent) return;
    res.status(500).json({ error: 'INTERNAL_ERROR', message: 'An unexpected error occurred' });
  });

  let server: Server;

  try {
    server = await new Promise<Server>((resolve, reject) => {
      const instance = app.listen(options.port, '0.0.0.0');

      instance.once('error', reject);
      instance.once('listening', () => resolve(instance));
    });
  } catch (error) {
    await health.shutdown().catch(console.error);
    throw error;
  }

  console.info(
    `[${options.serviceName}] Listening on port ${options.port}`,
  );

  let shutdownPromise: Promise<void> | undefined;

  const shutdown = (signal: string) => {
    if (shutdownPromise) return shutdownPromise;

    shutdownPromise = (async () => {
      console.info(`[${options.serviceName}] ${signal} received`);

      try {
        await closeServer(server);
      } finally {
        await health.shutdown();
      }

      console.info(`[${options.serviceName}] Shutdown complete`);
    })();

    return shutdownPromise;
  };

  process.once('SIGINT', () => {
    void shutdown('SIGINT').catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
  });

  process.once('SIGTERM', () => {
    void shutdown('SIGTERM').catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
  });
}
