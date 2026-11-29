import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { mentorProxy } from './agent-host/mentorProxy';
import { careerProxy } from './agent-host/careerProxy';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      careerProxy({
        apiKey: env.DEEPSEEK_API_KEY,
        baseUrl: env.DEEPSEEK_BASE_URL,
        model: env.DEEPSEEK_MODEL,
      }),
      mentorProxy({
        apiKey: env.DEEPSEEK_API_KEY,
        baseUrl: env.DEEPSEEK_BASE_URL,
        model: env.DEEPSEEK_MODEL,
        searchApiKey: env.TAVILY_API_KEY,
      }),
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/@xyflow/react')) return 'react-flow';
          },
        },
      },
    },
  };
});
