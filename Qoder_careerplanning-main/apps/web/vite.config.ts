import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { mentorProxy } from './agent-host/mentorProxy';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      mentorProxy({
        apiKey: env.DEEPSEEK_API_KEY,
        baseUrl: env.DEEPSEEK_BASE_URL,
        model: env.DEEPSEEK_MODEL,
      }),
    ],
  };
});
