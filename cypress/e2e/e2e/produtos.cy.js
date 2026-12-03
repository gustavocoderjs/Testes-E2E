// Testes E2E: gestão de produtos pela interface
import produtosPage from '../../support/pages/ProdutosPage';

describe('E2E | Produtos', () => {
  beforeEach(() => {
    cy.abrirProdutosLogado();
  });

  it('[CT-E2E-10] exibe os produtos da massa inicial', () => {
    produtosPage.linhas().should('have.length', 3);
    produtosPage.linhaDoProduto('TEC-001').should('contain', 'Teclado Mecânico').and('contain', '250,00');
  });

  it('[CT-E2E-11] cadastra um produto e ele aparece na lista', () => {
    cy.fixture('produtos').then(({ novo }) => {
      produtosPage.cadastrar(novo);

      produtosPage.mensagemProduto().should('have.class', 'sucesso').and('contain', 'HED-001 cadastrado');
      produtosPage.linhas().should('have.length', 4);
      produtosPage.linhaDoProduto('HED-001')
        .should('contain', novo.nome)
        .and('contain', '199,90')
        .find('[data-cy="celula-estoque"]')
        .should('have.text', '5');
      produtosPage.elemento('input-nome').should('have.value', ''); // formulário limpo
    });
  });

  it('[CT-E2E-12] mostra todos os erros de validação ao salvar o formulário vazio', () => {
    produtosPage.salvar();

    produtosPage.mensagemProduto()
      .should('have.class', 'erro')
      .and('contain', 'Nome é obrigatório')
      .and('contain', 'SKU é obrigatório')
      .and('contain', 'Preço deve ser um número')
      .and('contain', 'Estoque deve ser um número inteiro');
  });

  it('[CT-E2E-13] avisa quando o SKU já existe', () => {
    produtosPage.cadastrar({ nome: 'Teclado Novo', sku: 'TEC-001', preco: 100, estoque: 1 });
    produtosPage.mensagemProduto().should('have.text', 'SKU TEC-001 já cadastrado');
    produtosPage.linhas().should('have.length', 3);
  });

  it('[CT-E2E-14] nome com HTML é exibido como texto (proteção contra XSS)', () => {
    const nomeMalicioso = '<img src=x onerror=alert(1)>';
    produtosPage.cadastrar({ nome: nomeMalicioso, sku: 'XSS-001', preco: 1, estoque: 1 });

    produtosPage.linhaDoProduto('XSS-001').find('[data-cy="celula-nome"]').should('have.text', nomeMalicioso);
    produtosPage.linhaDoProduto('XSS-001').find('img').should('not.exist');
  });

  it('[CT-E2E-15] busca filtra por nome e por SKU', () => {
    produtosPage.buscar('mouse');
    produtosPage.linhas().should('have.length', 1).and('contain', 'MOU-001');

    produtosPage.buscar('MON');
    produtosPage.linhas().should('have.length', 1).and('contain', 'Monitor 24 pol');

    produtosPage.buscar('xyz');
    produtosPage.elemento('lista-vazia').should('be.visible');
  });

  it('[CT-E2E-16] exclui produto após confirmação', () => {
    cy.on('window:confirm', (texto) => {
      expect(texto).to.eq('Excluir o produto Mouse sem fio?');
      return true;
    });

    produtosPage.excluir('MOU-001');

    produtosPage.linhaDoProduto('MOU-001').should('not.exist');
    produtosPage.linhas().should('have.length', 2);
  });

  it('[CT-E2E-17] cancelar a confirmação mantém o produto', () => {
    cy.on('window:confirm', () => false);

    produtosPage.excluir('MOU-001');

    produtosPage.linhaDoProduto('MOU-001').should('exist');
  });

  it('[CT-E2E-18] campos do formulário têm rótulo associado (acessibilidade básica)', () => {
    cy.get('input, select').each(($campo) => {
      cy.get(`label[for="${$campo.attr('id')}"]`).should('exist');
    });
    produtosPage.linhaDoProduto('TEC-001')
      .find('[data-cy="botao-excluir"]')
      .should('have.attr', 'aria-label', 'Excluir Teclado Mecânico');
  });
});
