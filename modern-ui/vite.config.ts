import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5176,
    strictPort: false,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
        // 不移除/api前缀，因为服务器端使用/api/template等路由
        // rewrite: (path) => path.replace(/^\/api/, '')
      },
      // 代理上传和转换接口
      '/upload': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
      '/convert': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
      '/extracted-images': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      }
    }
  },
})
