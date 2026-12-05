import { Router } from 'express';

export interface ReadinessResult {
  ready: boolean;
  checks: {
    database: 'ok' | 'failed';
    rabbitmq: 'ok' | 'failed';
  };
}

export type ReadinessCheck = () => Promise<ReadinessResult>;

export function createHealthRouter(
  serviceName: string,
  checkReadiness: ReadinessCheck,
): Router {
  const router = Router();

  router.get('/health', (_request, response) => {
    response.status(200).json({
      status: 'ok',
      service: serviceName,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/ready', async (_request, response) => {
    try {
      const result = await checkReadiness();

      response.status(result.ready ? 200 : 503).json({
        status: result.ready ? 'ready' : 'not_ready',
        service: serviceName,
        checks: result.checks,
        timestamp: new Date().toISOString(),
      });
    } catch {
      response.status(503).json({
        status: 'not_ready',
        service: serviceName,
        checks: {
          database: 'failed',
          rabbitmq: 'failed',
        },
        timestamp: new Date().toISOString(),
      });
    }
  });

  return router;
}
