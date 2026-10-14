import { mockLLMResponse } from '../../demo/mock-llm.js';

// Harness'ı açar. CYPRESS_LLM_API_KEY tanımlıysa GERÇEK LLM kullanılır (demo videosu için önerilen),
// tanımlı değilse istekler sahte LLM'e yönlendirilir ve ekranda "MOCK LLM" etiketi görünür.
Cypress.Commands.add('openHarness', (page) => {
  cy.env(['LLM_API_KEY']).then(({ LLM_API_KEY: key }) => {
    const baseURL = Cypress.expose('LLM_BASE_URL');
    const model = Cypress.expose('LLM_MODEL');
    const llmCalls = [];
    if (!key) {
      cy.intercept('POST', 'https://llm.mock/v1/chat/completions', (req) => {
        llmCalls.push(req.body);
        req.reply(mockLLMResponse(req.body));
      }).as('llm');
    } else {
      cy.intercept('POST', `${baseURL}/chat/completions`, (req) => {
        llmCalls.push(req.body);
      }).as('llm');
    }
    cy.wrap(llmCalls).as('llmCalls');
    cy.visit(`/demo/harness.html?page=${encodeURIComponent(page)}`, {
      onBeforeLoad(win) {
        if (key) win.__TG_CFG__ = { baseURL, model, apiKey: key };
      },
    });
  });
  cy.get('[data-cy=analyze]').should('not.be.disabled');
});

Cypress.Commands.add('analyze', () => {
  cy.get('[data-cy=analyze]').click();
  cy.get('[data-cy=score-value]', { timeout: 120000 }).should('be.visible');
});

// Video izleyicisi için kısa duraklama (yalnızca demo spec'inde kullanılır).
Cypress.Commands.add('beat', (ms = 1200) => cy.wait(ms, { log: false }));
