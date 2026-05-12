import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    port: 3000,
    open: true
  },
  assetsInclude: ['ithappy/**', '**/*.fbx'],
  build: {
    assetsDir: 'static'
  }
})