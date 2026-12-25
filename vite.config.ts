import fs from 'node:fs';
import path from 'node:path';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

function copyAssetsPlugin() {
  return {
    name: 'copy-assets-to-dist',
    closeBundle() {
      const src = path.resolve(__dirname, 'assets');
      const dest = path.resolve(__dirname, 'dist', 'assets');
      if (fs.existsSync(src)) {
        fs.cpSync(src, dest, {recursive: true});
      }
      for (const file of ['manifest.webmanifest', 'sw.js']) {
        const fileSrc = path.resolve(__dirname, file);
        const fileDest = path.resolve(__dirname, 'dist', file);
        if (fs.existsSync(fileSrc)) {
          fs.copyFileSync(fileSrc, fileDest);
        }
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), copyAssetsPlugin()],
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    watch: {
      ignored: ['**/assets/**', '**/9131048838343212712/**'],
    },
  },
});
