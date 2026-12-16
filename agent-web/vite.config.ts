/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/chat": {
        target: "http://localhost:3000",
        changeOrigin: true,
        secure: false,
        ws: true, // 关键！启用 WebSocket/SSE 长连接代理
        // rewrite: (path) => path.replace(/^\/stream/, ""),
        headers: { // 防止缓存和压缩干扰流式输出
          "Accept": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive"
        }
      }
    }
  },
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
})
