import express from 'express';
import { createHmac } from 'node:crypto';

const app = express();
app.use(express.json());
const port = Number(process.env.PAYMENT_SIMULATOR_PORT ?? 4201);
const serviceUrl = process.env.APPLICATION_SERVICE_URL ?? 'http://localhost:4101';
const gatewaySecret = process.env.PAYMENT_GATEWAY_SECRET ?? 'local-payment-gateway-secret-change-me';

app.post('/payments/:paymentId/simulate', async (req, res) => {
  const status = req.body.status === 'FAILED' ? 'FAILED' : 'SUCCESS';
  const delayMs = Math.max(0, Math.min(Number(req.body.delayMs ?? 0), 60_000));
  const duplicates = Math.max(1, Math.min(Number(req.body.duplicates ?? 1), 5));
  const retries = Math.max(0, Math.min(Number(req.body.retries ?? 0), 5));
  const gatewayTxnId = String(req.body.gatewayTxnId ?? `SIM-${Date.now()}`);
  res.status(202).json({ accepted: true, paymentId: req.params.paymentId, status, delayMs, duplicates, retries });
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    for (let duplicate = 0; duplicate < duplicates; duplicate += 1) {
      await fetch(`${serviceUrl}/payments/${req.params.paymentId}/callback`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-gateway-signature': createHmac('sha256', gatewaySecret).update(`${req.params.paymentId}.${status}.${gatewayTxnId}.PAYMENT`).digest('base64url') },
        body: JSON.stringify({ status, gatewayTxnId }),
      }).catch(() => undefined);
    }
  }
});

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'payment-gateway-simulator' }));
app.listen(port, () => console.info(`[payment-simulator] Listening on ${port}`));
