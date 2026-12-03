// Testes E2E: jornada completa do usuário, do login ao pedido
import loginPage from '../../support/pages/LoginPage';
import produtosPage from '../../support/pages/ProdutosPage';

describe('E2E | Fluxo de pedido', () => {
  it('[CT-E2E-20] login -> cadastro de produto -> pedido com desconto -> estoque atualizado', () => {
    cy.fixture('usuarios').then(({ admin }) => {
      // 1. Login pela interface
      loginPage.visitar().login(admin.email, admin.senha);
      cy.location('pathname').should('eq', '/produtos');

      // 2. Cadastro de um produto novo
      produtosPage.cadastrar({ nome: 'Cadeira Ergonômica', sku: 'CAD-001', preco: 300, estoque: 4 });
      produtosPage.linhaDoProduto('CAD-001').should('exist');

      // 3. Pedido de 2 unidades = R$ 600,00 -> faixa de 5% de desconto
      produtosPage.fazerPedido('CAD-001', 2);

      produtosPage.mensagemPedido().should('have.text', 'Pedido realizado com sucesso');
      produtosPage.resumoPedido().within(() => {
        cy.get('[data-cy="pedido-subtotal"]').should('contain', '600,00');
        cy.get('[data-cy="pedido-desconto"]').should('contain', '30,00').and('contain', '(5%)');
        cy.get('[data-cy="pedido-total"]').should('contain', '570,00');
      });

      // 4. Estoque refletido na tela e no banco
      produtosPage.linhaDoProduto('CAD-001').find('[data-cy="celula-estoque"]').should('have.text', '2');
      cy.consultarBanco("SELECT estoque FROM produtos WHERE sku = 'CAD-001'").its('0.estoque').should('eq', 2);
    });
  });

  it('[CT-E2E-21] pedido acima do estoque mostra erro e não altera o estoque', () => {
    cy.abrirProdutosLogado();

    produtosPage.fazerPedido('MON-001', 5);

    produtosPage.mensagemPedido()
      .should('have.class', 'erro')
      .and('contain', 'Estoque insuficiente para "Monitor 24 pol" (disponível: 3)');
    produtosPage.resumoPedido().should('not.be.visible');
    produtosPage.linhaDoProduto('MON-001').find('[data-cy="celula-estoque"]').should('have.text', '3');
  });

  context('Responsividade', () => {
    ['iphone-x', 'ipad-2'].forEach((dispositivo) => {
      it(`[CT-E2E-22] fluxo de pedido funciona no ${dispositivo}`, () => {
        cy.viewport(dispositivo);
        cy.abrirProdutosLogado();

        produtosPage.elemento('form-pedido').should('be.visible');
        produtosPage.fazerPedido('TEC-001', 1);
        produtosPage.resumoPedido().should('be.visible');
        produtosPage.elemento('pedido-total').should('contain', '250,00');
      });
    });
  });
});
