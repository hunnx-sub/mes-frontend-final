import { defineConfig } from "vite";

export default defineConfig({
  server: {
    proxy: {
      // 프론트에서 /api로 시작하는 요청은 백엔드로 프록시
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
    },
  },
});
