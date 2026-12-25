import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { pool: 'forks', include: ['src/**/*.test.ts'] },
})
