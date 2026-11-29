import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // 保留内容 hash 以支持缓存；按依赖分组，避免单个 vendor 再次超过 500 kB。
        manualChunks(id) {
          const path = id.replaceAll('\\', '/');
          if (!path.includes('/node_modules/')) return;
          if (/\/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom)\//.test(path)) return 'vendor-react';
          if (/\/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(path)) return 'vendor-motion';
          if (path.includes('/node_modules/lucide-react/')) return 'vendor-icons';
          if (path.includes('/node_modules/zod/')) return 'vendor-validation';
          return 'vendor';
        },
      },
    },
  },
});
