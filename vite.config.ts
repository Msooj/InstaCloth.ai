import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current directory.
  // The third parameter '' ensures we load all variables, not just VITE_*
  const env = loadEnv(mode, '.', '');
  
  // Prioritize variable from .env, then fallback to system process.env
  // @ts-ignore
  const apiKey = env.API_KEY || process.env.API_KEY;

  return {
    define: {
      'process.env.API_KEY': JSON.stringify(apiKey),
    },
  };
});