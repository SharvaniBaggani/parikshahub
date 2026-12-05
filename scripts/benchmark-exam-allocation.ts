import { performance } from 'node:perf_hooks';

const candidates = 900_000;
const slots = 450 * 3 * 500;
const started = performance.now();
const used = new Set<number>();
for (let i = 0; i < candidates; i += 1) {
  const slot = (i * 2654435761) % slots;
  if (used.size < slots) used.add(slot);
}
const elapsed = performance.now() - started;
console.log(JSON.stringify({ candidates, districts: 30, centres: 450, shifts: 3, slots, allocated: used.size, elapsedMs: Math.round(elapsed), heapUsedMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) }));
