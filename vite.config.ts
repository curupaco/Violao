import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import {
  fetchAndExtractCifraClub,
  verifySupabaseToken,
} from './shared/cifraclub';

function cifraclubDevApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'cifraclub-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/cifraclub', async (rawReq, res, next) => {
        const req = rawReq as unknown as {
          method?: string;
          url?: string;
          headers: Record<string, string | undefined>;
        };
        if (req.method !== 'GET') {
          next();
          return;
        }

        const sendJson = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(body));
        };

        const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
        const supabaseAnonKey =
          env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;

        const isAuthorized = await verifySupabaseToken(
          req.headers.authorization,
          supabaseUrl,
          supabaseAnonKey,
        );

        if (!isAuthorized) {
          sendJson(401, { error: 'Não autorizado. Faça login novamente.' });
          return;
        }

        const reqUrl = new URL(req.url ?? '/', 'http://localhost');
        const targetUrl = reqUrl.searchParams.get('url');
        if (!targetUrl) {
          sendJson(400, { error: 'Informe a URL do Cifra Club.' });
          return;
        }

        try {
          const result = await fetchAndExtractCifraClub(targetUrl);
          sendJson(200, result);
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : 'Erro ao importar cifra do Cifra Club.';
          sendJson(422, { error: message });
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');

  return {
    plugins: [
      react(),
      tailwindcss(),
      cifraclubDevApiPlugin(env),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'pwa-192x192.png', 'pwa-512x512.png'],
        manifest: {
          name: 'Violão — Cifras & Estudos',
          short_name: 'Violão',
          description:
            'Aplicativo pessoal de cifras simplificadas em ChordPro para estudo de violão com leitura offline e tela ativa.',
          theme_color: '#09090b',
          background_color: '#09090b',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          lang: 'pt-BR',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/.*\.supabase\.co\/rest\/v1\/.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'supabase-api-cache',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
      }),
    ],
  };
});
