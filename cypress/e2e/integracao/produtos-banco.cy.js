// Testes de integração: UI -> API -> banco de dados (validação com SQL)
import produtosPage from '../../support/pages/ProdutosPage';

describe('Integração | Produtos persistidos no banco', () => {
  beforeEach(() => {
    cy.abrirProdutosLogado();
  });

  it('[CT-INT-01] produto cadastrado pela tela é gravado corretamente no banco', () => {
    cy.fixture('produtos').then(({ novo }) => {
      cy.intercept('POST', '/api/produtos').as('criarProduto');

      produtosPage.cadastrar({ ...novo, sku: 'hed-001' });
      cy.wait('@criarProduto').its('response.statusCode').should('eq', 201);

      cy.consultarBanco('SELECT nome, sku, preco, estoque FROM produtos WHERE sku = ?', ['HED-001']).then((linhas) => {
        expect(linhas).to.have.length(1);
        expect(linhas[0]).to.deep.eq({ nome: novo.nome, sku: 'HED-001', preco: novo.preco, estoque: novo.estoque });
      });
    });
  });

  it('[CT-INT-02] cadastro inválido pela tela não grava nada no banco', () => {
    produtosPage.cadastrar({ nome: 'Produto sem preço', sku: 'SEM-001', estoque: 1 });
    produtosPage.mensagemProduto().should('contain', 'Preço deve ser um número');

    cy.consultarBanco('SELECT COUNT(*) AS total FROM produtos').its('0.total').should('eq', 3);
  });

  it('[CT-INT-03] exclusão pela tela remove o registro do banco', () => {
    cy.consultarBanco("SELECT COUNT(*) AS total FROM produtos WHERE sku = 'MOU-001'").its('0.total').should('eq', 1);

    produtosPage.excluir('MOU-001');
    produtosPage.mensagemProduto().should('contain', 'Produto excluído com sucesso');

    cy.consultarBanco("SELECT COUNT(*) AS total FROM produtos WHERE sku = 'MOU-001'").its('0.total').should('eq', 0);
  });
});
