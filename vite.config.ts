import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'
import { resolve } from 'path'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isProd = mode === 'production'

  return {
    // 使用相对路径，便于部署到 GitHub Pages 子路径与 Cloudflare Pages 根路径
    base: './',
    plugins: [
      react(
        isProd
          ? {}
          : {
              // react-dev-locator 会把本地源码路径注入 DOM，仅在开发环境启用
              babel: { plugins: ['react-dev-locator'] },
            },
      ),
      tsconfigPaths(),
    ],
    // 生产构建移除 console / debugger
    esbuild: isProd ? { drop: ['console', 'debugger'] } : undefined,
    build: {
      target: 'es2020',
      // 不再输出 sourcemap，避免线上泄露完整源码
      sourcemap: false,
      // 构建产物单独放 /build，便于 _headers 做 immutable 强缓存
      // （/assets 留给不带 hash 的图片资源）
      assetsDir: 'build',
      assetsInlineLimit: 4096,
      cssMinify: true,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 900,
      // 多页面入口：主页 + 真实案例页
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          cases: resolve(__dirname, 'cases.html'),
        },
        output: {
          manualChunks: {
            react: ['react', 'react-dom'],
            motion: ['framer-motion'],
            icons: ['lucide-react'],
          },
        },
      },
    },
  }
})
