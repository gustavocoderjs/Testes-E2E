// Testes de API: autenticação
describe('API | Autenticação', () => {
  it('[CT-API-01] login válido retorna 200, token e nome do usuário', () => {
    cy.fixture('usuarios').then(({ admin }) => {
      cy.api({ method: 'POST', url: '/api/login', body: { email: admin.email, senha: admin.senha }, autenticado: false })
        .then(({ status, body }) => {
          expect(status).to.eq(200);
          expect(body.token).to.match(/^[0-9a-f-]{36}$/);
          expect(body.nome).to.eq(admin.nome);
        });
    });
  });

  it('[CT-API-02] e-mail é aceito com maiúsculas e espaços', () => {
    cy.api({ method: 'POST', url: '/api/login', body: { email: '  ADMIN@MiniErp.com ', senha: 'Senha@123' }, autenticado: false })
      .its('status')
      .should('eq', 200);
  });

  it('[CT-API-03] senha incorreta retorna 401 sem revelar qual campo está errado', () => {
    cy.fixture('usuarios').then(({ senhaErrada }) => {
      cy.api({ method: 'POST', url: '/api/login', body: senhaErrada, autenticado: false }).then(({ status, body }) => {
        expect(status).to.eq(401);
        expect(body.erro).to.eq('E-mail ou senha inválidos');
        expect(body).not.to.have.property('token');
      });
    });
  });

  // Teste orientado a dados: o mesmo cenário com várias entradas inválidas
  const corposIncompletos = [{}, { email: 'admin@minierp.com' }, { senha: 'Senha@123' }, { email: '', senha: '' }];
  corposIncompletos.forEach((corpo) => {
    it(`[CT-API-04] campos obrigatórios: ${JSON.stringify(corpo)} retorna 400`, () => {
      cy.api({ method: 'POST', url: '/api/login', body: corpo, autenticado: false }).then(({ status, body }) => {
        expect(status).to.eq(400);
        expect(body.erro).to.eq('E-mail e senha são obrigatórios');
      });
    });
  });

  it('[CT-API-05] rotas protegidas exigem token válido', () => {
    cy.api({ url: '/api/produtos', autenticado: false }).its('status').should('eq', 401);
    cy.request({
      url: '/api/produtos',
      headers: { Authorization: 'Bearer token-falso' },
      failOnStatusCode: false,
    }).its('status').should('eq', 401);
  });

  it('[CT-API-06] logout invalida o token', () => {
    cy.autenticarApi();
    cy.api({ url: '/api/produtos' }).its('status').should('eq', 200);
    cy.api({ method: 'POST', url: '/api/logout' }).its('status').should('eq', 204);
    cy.api({ url: '/api/produtos' }).its('status').should('eq', 401);
  });
});
