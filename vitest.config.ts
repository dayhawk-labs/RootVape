import { defineConfig } from 'vitest/config';
// Detailed synchronous WASM builds need headroom on shared runners. Geometry
// sample budgets and all closure/volume/export assertions remain independent.
export default defineConfig({ test: { environment: 'node', testTimeout: 120000, hookTimeout: 120000, maxWorkers: 1 } });

