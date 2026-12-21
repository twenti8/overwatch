import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {fetchSteamPatch, validateAppId} from './lib/steamPatch';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'local-api-patch-middleware',
        configureServer(server) {
          server.middlewares.use('/api/patch', async (req, res, next) => {
            const urlPath = req.url || '';
            if (urlPath !== '' && !urlPath.startsWith('?') && !urlPath.startsWith('/')) {
              next();
              return;
            }
            const method = (req.method || 'GET').toUpperCase();
            if (method !== 'GET' && method !== 'HEAD') {
              res.statusCode = 405;
              res.setHeader('Allow', 'GET, HEAD');
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({error: 'รองรับเฉพาะเมธอด GET และ HEAD เท่านั้น'}));
              return;
            }

            let appId: string;
            try {
              const parsed = new URL(req.url || '/', 'http://localhost');
              appId = validateAppId(parsed.searchParams.get('appid'));
            } catch (err) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(
                JSON.stringify({
                  error: err instanceof Error ? err.message : 'พารามิเตอร์ appid ไม่ถูกต้อง',
                }),
              );
              return;
            }

            try {
              const data = await fetchSteamPatch(appId);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
              if (method === 'HEAD') {
                res.end();
                return;
              }
              res.end(JSON.stringify(data));
            } catch (err) {
              res.statusCode = 502;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(
                JSON.stringify({
                  error:
                    err instanceof Error
                      ? err.message
                      : 'ไม่สามารถเชื่อมต่อข้อมูลแพตช์จาก Steam ได้ในขณะนี้',
                  appId,
                }),
              );
            }
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
