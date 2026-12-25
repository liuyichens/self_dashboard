import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 24678,
    strictPort: false,
  },
  preview: {
    port: 24679,
    strictPort: false,
  },
})
