import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { generateAIResponse, getActiveProviderName } from './src/ai/provider.js';

async function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  Object.assign(process.env, env);

  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 3000,
    },
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res, next) => {
        if (req.method !== 'POST') {
          return next();
        }

        try {
          const { message, messages, transactions, currency } = await parseJsonBody(req);
          const text = await generateAIResponse({
            question: message,
            history: messages,
            context: { transactions: transactions || [], currency: currency || 'USD' },
          });
          const provider = getActiveProviderName();

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ text, provider }));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: error.message || 'AI request failed.' }));
        }
      });
    },
  };
});
