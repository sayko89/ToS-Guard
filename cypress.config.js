import { defineConfig } from 'cypress';

export default defineConfig({
  video: true,
  videoCompression: 32,
  viewportWidth: 1280,
  viewportHeight: 800,
  defaultCommandTimeout: 15000,
  e2e: {
    baseUrl: 'http://localhost:8787',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
  },
  // Canlı LLM ile kayıt için: CYPRESS_LLM_API_KEY, CYPRESS_LLM_BASE_URL, CYPRESS_LLM_MODEL
  env: {
    LLM_BASE_URL: 'https://api.openai.com/v1',
    LLM_MODEL: 'gpt-4.1-mini',
  },
});
