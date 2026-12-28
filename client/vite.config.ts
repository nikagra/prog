import { defineConfig } from 'vitest/config';

// Dane i replay.mjs leżą poza katalogiem klienta, dlatego serwer musi widzieć całe repozytorium.
export default defineConfig({
  server: { port: 5183, strictPort: true, fs: { allow: ['..'] } },
  preview: { port: 5183, strictPort: true },
  test: { include: ['test/**/*.test.ts'] },
});
