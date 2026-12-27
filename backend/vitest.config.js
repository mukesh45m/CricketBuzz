import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    fileParallelism: false,
    testTimeout: 25000,
    hookTimeout: 35000,
    env: {
      BCRYPT_ROUNDS: '4',
    },
  },
});
