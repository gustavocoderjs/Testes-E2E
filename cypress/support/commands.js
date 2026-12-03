// Comandos customizados reutilizados pelas suítes de API, integração e E2E.

/** Restaura o banco de teste para a massa de dados inicial. */
Cypress.Commands.add('resetarBanco', () => {
  cy.request('POST', '/api/test/reset').its('status').should('eq', 204);
});

/** Faz login pela API e guarda o token para as próximas chamadas. */
Cypress.Commands.add('autenticarApi', () => {
  cy.fixture('usuarios').then(({ admin }) => {
    cy.request('POST', '/api/login', { email: admin.email, senha: admin.senha })
      .its('body.token')
      .then((token) => Cypress.env('token', token));
  });
});

/**
 * Wrapper do cy.request para a API do Mini ERP.
 * - envia o token automaticamente (autenticado: false para desligar)
 * - não falha em status 4xx/5xx, para que o teste valide o status esperado
 */
Cypress.Commands.add('api', ({ method = 'GET', url, body, autenticado = true }) => {
  return cy.request({
    method,
    url,
    body,
    failOnStatusCode: false,
    headers: autenticado ? { Authorization: `Bearer ${Cypress.env('token')}` } : {},
  });
});

/** Executa um SELECT no banco de teste (ver cypress.config.js). */
Cypress.Commands.add('consultarBanco', (sql, parametros = []) => {
  return cy.task('consultarBanco', { sql, parametros });
});

/**
 * Login programático: autentica pela API e abre a tela de produtos já logado.
 * Evita repetir o fluxo de login pela UI em todo teste (mais rápido e estável).
 */
Cypress.Commands.add('abrirProdutosLogado', () => {
  cy.fixture('usuarios').then(({ admin }) => {
    cy.request('POST', '/api/login', { email: admin.email, senha: admin.senha }).then(({ body }) => {
      cy.visit('/produtos', {
        onBeforeLoad(win) {
          win.localStorage.setItem('token', body.token);
          win.localStorage.setItem('nomeUsuario', body.nome);
        },
      });
    });
  });
});
