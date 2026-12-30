import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// テストは 2 つの環境で動かす。どちらも `npm test` の 1 回で動く（docs/architecture.md 5.15）
// 総当たりで調べるテストがある。遅い機械や、ほかの検査と並べて動かしたときに、時間切れだけで落ちないように、1 件の制限を長くする
export default defineConfig({
  test: {
    projects: [
      {
        // エンジンと、画面のモデルのテストは、DOM の無い Node.js の上で動かす（要件 ENG-01）
        test: { name: 'node', environment: 'node', testTimeout: 30_000, include: ['tests/**/*.test.ts'] },
      },
      {
        // 画面を動かすテスト。happy-dom の上で動かす
        plugins: [react()],
        test: { name: 'dom', environment: 'happy-dom', testTimeout: 30_000, include: ['tests/ui/**/*.test.tsx'], setupFiles: ['tests/ui/setup.ts'] },
      },
    ],
  },
});
