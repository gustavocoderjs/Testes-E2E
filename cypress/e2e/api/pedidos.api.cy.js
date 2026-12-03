// Testes de API: pedidos, faixas de desconto e controle de estoque
describe('API | Pedidos', () => {
  const criarPedido = (itens) => cy.api({ method: 'POST', url: '/api/pedidos', body: { itens } });

  beforeEach(() => {
    cy.autenticarApi();
  });

  it('[CT-API-20] pedido abaixo de R$ 500 não recebe desconto', () => {
    criarPedido([{ produtoId: 2, quantidade: 3 }]).then(({ status, body }) => {
      expect(status).to.eq(201);
      expect(body).to.include({ subtotal: 269.7, percentualDesconto: 0, desconto: 0, total: 269.7 });
    });
  });

  it('[CT-API-21] pedido de exatamente R$ 500 recebe 5% (valor limite)', () => {
    criarPedido([{ produtoId: 1, quantidade: 2 }]).its('body').should('include', {
      subtotal: 500,
      percentualDesconto: 5,
      desconto: 25,
      total: 475,
    });
  });

  it('[CT-API-22] pedido acima de R$ 1.000 recebe 10% e soma vários itens', () => {
    criarPedido([
      { produtoId: 3, quantidade: 1 },
      { produtoId: 1, quantidade: 1 },
    ]).then(({ body }) => {
      expect(body.itens).to.have.length(2);
      expect(body).to.include({ subtotal: 1149, percentualDesconto: 10, desconto: 114.9, total: 1034.1 });
    });
  });

  it('[CT-API-23] quantidade maior que o estoque retorna 422', () => {
    criarPedido([{ produtoId: 3, quantidade: 4 }]).then(({ status, body }) => {
      expect(status).to.eq(422);
      expect(body.erro).to.contain('Estoque insuficiente').and.contain('disponível: 3');
    });
  });

  const entradasInvalidas = [
    { caso: 'lista de itens vazia', itens: [] },
    { caso: 'itens ausente', itens: undefined },
    { caso: 'quantidade zero', itens: [{ produtoId: 1, quantidade: 0 }] },
    { caso: 'produto inexistente', itens: [{ produtoId: 999, quantidade: 1 }] },
    { caso: 'produto repetido', itens: [{ produtoId: 1, quantidade: 1 }, { produtoId: 1, quantidade: 1 }] },
  ];
  entradasInvalidas.forEach(({ caso, itens }) => {
    it(`[CT-API-24] rejeita ${caso} com 400`, () => {
      criarPedido(itens).its('status').should('eq', 400);
    });
  });

  it('[CT-API-25] consulta o pedido criado e retorna 404 para pedido inexistente', () => {
    criarPedido([{ produtoId: 1, quantidade: 1 }]).then(({ body }) => {
      cy.api({ url: `/api/pedidos/${body.id}` }).then((resposta) => {
        expect(resposta.status).to.eq(200);
        expect(resposta.body.total).to.eq(250);
        expect(resposta.body.itens[0]).to.include({ produtoId: 1, quantidade: 1, precoUnitario: 250 });
      });
    });
    cy.api({ url: '/api/pedidos/9999' }).its('status').should('eq', 404);
  });
});
