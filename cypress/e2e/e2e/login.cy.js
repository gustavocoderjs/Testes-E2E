// Testes E2E: jornada de autenticação pela interface
import loginPage from '../../support/pages/LoginPage';

describe('E2E | Login', () => {
  beforeEach(() => {
    loginPage.visitar();
  });

  it('[CT-E2E-01] usuário válido entra e vê seu nome no topo', () => {
    cy.fixture('usuarios').then(({ admin }) => {
      loginPage.login(admin.email, admin.senha);

      cy.location('pathname').should('eq', '/produtos');
      cy.get('[data-cy="nome-usuario"]').should('have.text', admin.nome);
    });
  });

  it('[CT-E2E-02] senha errada mostra mensagem e mantém o usuário no login', () => {
    cy.fixture('usuarios').then(({ senhaErrada }) => {
      loginPage.login(senhaErrada.email, senhaErrada.senha);

      loginPage.mensagem().should('be.visible').and('have.text', 'E-mail ou senha inválidos');
      cy.location('pathname').should('eq', '/');
    });
  });

  it('[CT-E2E-03] campos vazios são barrados antes de chamar a API', () => {
    cy.intercept('POST', '/api/login').as('login');

    loginPage.entrar();

    loginPage.mensagem().should('have.text', 'Preencha e-mail e senha');
    cy.get('@login.all').should('have.length', 0);
  });

  it('[CT-E2E-04] acessar /produtos sem login redireciona para o login', () => {
    cy.visit('/produtos');
    cy.location('pathname').should('eq', '/');
  });

  it('[CT-E2E-05] sair encerra a sessão', () => {
    cy.fixture('usuarios').then(({ admin }) => {
      loginPage.login(admin.email, admin.senha);
      cy.get('[data-cy="botao-sair"]').click();

      cy.location('pathname').should('eq', '/');
      cy.visit('/produtos');
      cy.location('pathname').should('eq', '/');
    });
  });
});
