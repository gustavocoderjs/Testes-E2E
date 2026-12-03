// Testes unitários das regras do pedido (TDD), com foco em análise de valor limite.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { calcularPedido, percentualDesconto, ErroRegraNegocio } = require('../../src/regras/pedido');

const produtos = new Map([
  [1, { id: 1, nome: 'Teclado Mecânico', preco: 250, estoque: 10 }],
  [2, { id: 2, nome: 'Mouse sem fio', preco: 89.9, estoque: 25 }],
  [3, { id: 3, nome: 'Item de 499,99', preco: 499.99, estoque: 5 }],
  [4, { id: 4, nome: 'Item de 999,99', preco: 999.99, estoque: 5 }],
  [5, { id: 5, nome: 'Centavo', preco: 0.01, estoque: 5 }],
]);

describe('percentualDesconto (valores limite, em centavos)', () => {
  const casos = [
    [49999, 0],
    [50000, 5],
    [99999, 5],
    [100000, 10],
  ];
  for (const [centavos, esperado] of casos) {
    it(`subtotal de ${centavos} centavos => ${esperado}%`, () => {
      assert.equal(percentualDesconto(centavos), esperado);
    });
  }
});

describe('calcularPedido', () => {
  it('não sofre erro de ponto flutuante (3 x 89,90 = 269,70)', () => {
    const pedido = calcularPedido([{ produtoId: 2, quantidade: 3 }], produtos);
    assert.equal(pedido.subtotal, 269.7);
    assert.equal(pedido.total, 269.7);
  });

  it('sem desconto em R$ 499,99', () => {
    const pedido = calcularPedido([{ produtoId: 3, quantidade: 1 }], produtos);
    assert.equal(pedido.percentualDesconto, 0);
    assert.equal(pedido.total, 499.99);
  });

  it('5% de desconto exatamente em R$ 500,00', () => {
    const pedido = calcularPedido(
      [{ produtoId: 3, quantidade: 1 }, { produtoId: 5, quantidade: 1 }],
      produtos
    );
    assert.equal(pedido.subtotal, 500);
    assert.equal(pedido.desconto, 25);
    assert.equal(pedido.total, 475);
  });

  it('5% em R$ 999,99 e 10% exatamente em R$ 1.000,00', () => {
    const p1 = calcularPedido([{ produtoId: 4, quantidade: 1 }], produtos);
    assert.equal(p1.percentualDesconto, 5);
    const p2 = calcularPedido([{ produtoId: 4, quantidade: 1 }, { produtoId: 5, quantidade: 1 }], produtos);
    assert.equal(p2.percentualDesconto, 10);
    assert.equal(p2.total, 900);
  });

  it('permite comprar exatamente o estoque disponível', () => {
    const pedido = calcularPedido([{ produtoId: 1, quantidade: 10 }], produtos);
    assert.equal(pedido.subtotal, 2500);
  });

  it('bloqueia quantidade acima do estoque com status 422', () => {
    assert.throws(
      () => calcularPedido([{ produtoId: 1, quantidade: 11 }], produtos),
      (erro) => erro instanceof ErroRegraNegocio && erro.status === 422
    );
  });

  it('rejeita pedido vazio, quantidade zero, produto inexistente e produto repetido', () => {
    const invalidos = [
      [],
      [{ produtoId: 1, quantidade: 0 }],
      [{ produtoId: 1, quantidade: 1.5 }],
      [{ produtoId: 99, quantidade: 1 }],
      [{ produtoId: 1, quantidade: 1 }, { produtoId: 1, quantidade: 2 }],
    ];
    for (const itens of invalidos) {
      assert.throws(() => calcularPedido(itens, produtos), (e) => e.status === 400, JSON.stringify(itens));
    }
  });
});
