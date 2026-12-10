import { join } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': join(__dirname, 'src'),
      '@root': join(__dirname),
      '@@': join(__dirname, 'src', '.umi'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setupTests.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    // Exclude Umi integration tests that depend on @umijs/max test infrastructure
    // These require Umi's Jest runner and cannot be used with Vitest directly
    exclude: [
      'src/pages/user/login/login.test.tsx',
      'node_modules',
      'dist',
      '.umi',
      // 子项目各自独立安装依赖、自己跑测试，主项目的用例不该把它们捞进来
      'qiankun-form-designer',
      'website',
      'mobile',
    ],
    deps: {
      optimizer: {
        client: {
          // @antv/x6@3.x ships CJS in lib/ but declares "type": "module", so
          // Node's ESM loader chokes on the default entry. happy-dom tests
          // run in vitest's `client` environment (not ssr), so enable the
          // client-side optimizer to pre-bundle the package via esbuild —
          // CJS becomes a single ESM bundle, including transitive internal
          // requires like `require('./shape')`.
          enabled: true,
          include: ['@antv/x6'],
        },
      },
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/.umi/**',
        'src/services/ant-design-pro/**',
        'src/**/*.d.ts',
        'src/**/index.style.ts',
      ],
    },
    passWithNoTests: true,
    testTimeout: 15000,
  },
});
