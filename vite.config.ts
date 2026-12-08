import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv, type ProxyOptions } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  const llmProxy: Record<string, ProxyOptions> = {
    '/llm': {
      target: env.FREELLMAPI_URL || 'http://localhost:3001',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/llm/, ''),
      configure: (proxy) => {
        proxy.on('error', (_err, _req, res) => {
          // When no local AI gateway is running, return a clean JSON marker instead
          // of a 502 Bad Gateway so the browser logs zero console errors offline.
          if (res && 'writeHead' in res && !res.headersSent) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ offline: true, choices: [], data: [] }));
          }
        });
      },
    },
  };

  return {
    base: './',
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      open: false,
      proxy: llmProxy,
    },
    preview: {
      proxy: llmProxy,
    },
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
    },
  };
});
