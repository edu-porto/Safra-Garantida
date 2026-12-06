import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['engine/tests/**/*.test.ts', 'app/src/**/*.test.{ts,tsx}'],
    coverage: { include: ['engine/src/**'] },
  },
});
