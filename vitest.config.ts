import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // エンジンのテストは、DOM の無い Node.js の上で動かす（要件 ENG-01）
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
