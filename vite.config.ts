import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // The third parameter '' ensures we load all variables, not just VITE_*
  // @ts-ignore
  const env = loadEnv(mode, process.cwd(), '');
  
  // Prioritize variable from .env, then fallback to system process.env, then empty string
  // @ts-ignore
  const apiKey = env.API_KEY || process.env.API_KEY || "";

  return {
    define: {
      // JSON.stringify ensures it's injected as a string literal, e.g. "AIza..." or ""
      'process.env.API_KEY': JSON.stringify(apiKey),
    },
  };
});