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
  // Gizli anahtar cy.env() ile, herkese açık yapılandırma Cypress.expose() ile okunur.
  env: {
    LLM_API_KEY: process.env.CYPRESS_LLM_API_KEY,
  },
  expose: {
    LLM_BASE_URL: process.env.CYPRESS_LLM_BASE_URL || 'https://api.openai.com/v1',
    LLM_MODEL: process.env.CYPRESS_LLM_MODEL || 'gpt-4.1-mini',
  },
});
