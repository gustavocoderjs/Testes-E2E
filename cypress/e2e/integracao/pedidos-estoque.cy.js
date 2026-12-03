// Testes de integração: pedido x estoque x banco de dados
describe('Integração | Pedido baixa o estoque de forma consistente', () => {
  beforeEach(() => {
    cy.autenticarApi();
  });

  it('[CT-INT-10] pedido aprovado grava pedido + itens e baixa o estoque (consulta com JOIN)', () => {
    cy.api({
      method: 'POST',
      url: '/api/pedidos',
      body: { itens: [{ produtoId: 1, quantidade: 2 }, { produtoId: 2, quantidade: 5 }] },
    }).then(({ status, body }) => {
      expect(status).to.eq(201);

      cy.consultarBanco(
        `SELECT p.sku, i.quantidade, i.preco_unitario AS precoUnitario, p.estoque
           FROM itens_pedido i
           JOIN produtos p ON p.id = i.produto_id
          WHERE i.pedido_id = ?
          ORDER BY p.sku`,
        [body.id]
      ).then((linhas) => {
        expect(linhas).to.deep.eq([
          { sku: 'MOU-001', quantidade: 5, precoUnitario: 89.9, estoque: 20 },
          { sku: 'TEC-001', quantidade: 2, precoUnitario: 250, estoque: 8 },
        ]);
      });

      cy.consultarBanco('SELECT total FROM pedidos WHERE id = ?', [body.id]).its('0.total').should('eq', body.total);
    });
  });

  it('[CT-INT-11] pedido recusado por estoque NÃO grava nada (transação com rollback)', () => {
    // Cenário não trivial: o 1º item é válido e o 2º não tem estoque.
    // Sem transação, o estoque do 1º item seria baixado mesmo com o pedido recusado.
    cy.api({
      method: 'POST',
      url: '/api/pedidos',
      body: { itens: [{ produtoId: 1, quantidade: 1 }, { produtoId: 3, quantidade: 10 }] },
    }).its('status').should('eq', 422);

    cy.consultarBanco('SELECT COUNT(*) AS total FROM pedidos').its('0.total').should('eq', 0);
    cy.consultarBanco('SELECT COUNT(*) AS total FROM itens_pedido').its('0.total').should('eq', 0);
    cy.consultarBanco('SELECT sku, estoque FROM produtos ORDER BY sku').should('deep.eq', [
      { sku: 'MON-001', estoque: 3 },
      { sku: 'MOU-001', estoque: 25 },
      { sku: 'TEC-001', estoque: 10 },
    ]);
  });

  it('[CT-INT-12] estoque nunca fica negativo após pedidos em sequência', () => {
    const pedirMonitor = () =>
      cy.api({ method: 'POST', url: '/api/pedidos', body: { itens: [{ produtoId: 3, quantidade: 2 }] } });

    pedirMonitor().its('status').should('eq', 201);
    pedirMonitor().its('status').should('eq', 422); // só resta 1

    cy.consultarBanco('SELECT estoque FROM produtos WHERE id = 3').its('0.estoque').should('eq', 1);
    cy.consultarBanco('SELECT COUNT(*) AS negativos FROM produtos WHERE estoque < 0').its('0.negativos').should('eq', 0);
  });
});
