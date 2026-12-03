import './commands';

// Cada teste começa com a massa de dados padrão: testes independentes e repetíveis.
beforeEach(() => {
  cy.resetarBanco();
});
