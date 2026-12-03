// Testes de integração front-end x API com cy.intercept:
// simulam respostas que são difíceis de reproduzir no ambiente real.
import produtosPage from '../../support/pages/ProdutosPage';

describe('Integração | Comportamento da tela diante de respostas da API', () => {
  it('[CT-INT-20] erro 500 na listagem mostra mensagem amigável', () => {
    cy.intercept('GET', '/api/produtos*', { statusCode: 500, body: { erro: 'Erro interno' } }).as('lista');
    cy.abrirProdutosLogado();
    cy.wait('@lista');

    produtosPage.elemento('erro-lista')
      .should('be.visible')
      .and('have.text', 'Não foi possível carregar os produtos. Tente novamente.');
    produtosPage.linhas().should('not.exist');
  });

  it('[CT-INT-21] resposta lenta exibe "Carregando" até os dados chegarem', () => {
    cy.intercept('GET', '/api/produtos*', (req) => {
      req.on('response', (res) => res.setDelay(1500));
    }).as('lista');
    cy.abrirProdutosLogado();

    produtosPage.elemento('carregando').should('be.visible');
    cy.wait('@lista');
    produtosPage.elemento('carregando').should('not.be.visible');
    produtosPage.linhas().should('have.length', 3);
  });

  it('[CT-INT-22] lista vazia mostra estado vazio', () => {
    cy.intercept('GET', '/api/produtos*', { statusCode: 200, body: [] });
    cy.abrirProdutosLogado();

    produtosPage.elemento('lista-vazia').should('be.visible');
  });

  it('[CT-INT-23] sessão expirada (401) leva o usuário de volta ao login', () => {
    cy.intercept('GET', '/api/produtos*', { statusCode: 401, body: { erro: 'Não autenticado' } });
    cy.abrirProdutosLogado();

    cy.location('pathname').should('eq', '/');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('token')).to.be.null;
    });
  });

  it('[CT-INT-24] a busca envia o termo correto para a API', () => {
    cy.abrirProdutosLogado();
    cy.intercept({ method: 'GET', pathname: '/api/produtos', query: { busca: 'teclado' } }).as('busca');

    produtosPage.buscar('teclado');

    // O debounce de 300 ms faz a tela enviar UMA requisição com o termo completo
    cy.wait('@busca').its('response.statusCode').should('eq', 200);
    cy.get('@busca.all').should('have.length', 1);
    produtosPage.linhas().should('have.length', 1).and('contain', 'TEC-001');
  });
});
