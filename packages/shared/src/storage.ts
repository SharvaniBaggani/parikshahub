import { loadInfrastructureConfig } from './config.js';
import { createHash, createHmac } from 'node:crypto';

export function createObjectStorageClient() {
  const config = loadInfrastructureConfig();
  return { endpoint: config.S3_ENDPOINT, bucket: config.S3_BUCKET, region: config.S3_REGION, accessKey: config.S3_ACCESS_KEY, secretKey: config.S3_SECRET_KEY };
}

function sign(key: Buffer | string, value: string) { return createHmac('sha256', key).update(value).digest(); }
async function request(method: string, path: string, body: Uint8Array | string | undefined, contentType?: string) {
  const c = createObjectStorageClient(); const url = new URL(`${c.endpoint.replace(/\/$/, '')}/${path.replace(/^\//, '')}`); const payload = body === undefined ? Buffer.alloc(0) : Buffer.from(body); const hash = createHash('sha256').update(payload).digest('hex'); const date = new Date(); const amzDate = date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'); const shortDate = amzDate.slice(0, 8); const host = url.host; const canonicalUri = url.pathname.split('/').map(encodeURIComponent).join('/').replace(/%2F/g, '/'); const headers: Record<string, string> = { host, 'x-amz-content-sha256': hash, 'x-amz-date': amzDate }; if (contentType) headers['content-type'] = contentType; const signedHeaders = Object.keys(headers).sort().join(';'); const canonicalHeaders = Object.keys(headers).sort().map((k) => `${k}:${headers[k].trim()}\n`).join(''); const canonical = [method, canonicalUri, url.search.slice(1), canonicalHeaders, signedHeaders, hash].join('\n'); const scope = `${shortDate}/${c.region}/s3/aws4_request`; const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${createHash('sha256').update(canonical).digest('hex')}`; const signingKey = sign(sign(sign(`AWS4${c.secretKey}`, shortDate), c.region), 's3'); const signature = createHmac('sha256', sign(signingKey, 'aws4_request')).update(stringToSign).digest('hex'); headers.authorization = `AWS4-HMAC-SHA256 Credential=${c.accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`; return fetch(url, { method, headers, ...(method === 'GET' || method === 'HEAD' ? {} : { body: payload }) });
}

export async function ensureObjectStorageBucket(): Promise<void> {
  const { bucket } = createObjectStorageClient();
  const response = await request('HEAD', bucket, undefined);
  if (response.ok) return;
  const created = await request('PUT', bucket, undefined);
  if (!created.ok) throw new Error(`Object storage bucket setup failed: ${created.status}`);
}

export async function putObject(key: string, body: Uint8Array | string, contentType = 'application/octet-stream') {
  const { bucket } = createObjectStorageClient();
  const response = await request('PUT', `${bucket}/${key}`, typeof body === 'string' ? body : Buffer.from(body), contentType);
  if (!response.ok) throw new Error(`Object storage upload failed: ${response.status} ${await response.text()}`);
}

export async function getObject(key: string): Promise<Uint8Array> {
  const { bucket } = createObjectStorageClient();
  const response = await request('GET', `${bucket}/${key}`, undefined);
  if (!response.ok) throw new Error(`Object storage download failed: ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}
