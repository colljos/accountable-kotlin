import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The dev server sends the API, the client settings and, in local test mode, the stand-in for Supabase Auth to the
// Spring backend. The end-to-end tests point both at their own ports.
const apiTarget = process.env.ACCOUNTABLE_API_URL ?? 'http://localhost:8080';
const port = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173);

export default defineConfig({
  plugins: [react()],
  server: {
    port,
    strictPort: true,
    proxy: {
      '/api': apiTarget,
      '/auth/v1': apiTarget,
      '/config.json': apiTarget,
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        'src/api/types.ts',
        'src/main.tsx',
      ],
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
  },
});
