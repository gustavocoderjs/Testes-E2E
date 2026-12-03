// Testes unitários escritos ANTES da implementação (ciclo TDD: red -> green -> refactor).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { validarProduto } = require('../../src/regras/produto');

const produtoValido = () => ({ nome: 'Teclado Mecânico', sku: 'TEC-001', preco: 250, estoque: 10 });

describe('validarProduto', () => {
  it('aceita um produto válido', () => {
    assert.deepEqual(validarProduto(produtoValido()), []);
  });

  it('exige nome', () => {
    assert.ok(validarProduto({ ...produtoValido(), nome: '   ' }).includes('Nome é obrigatório'));
  });

  it('valida tamanho do nome nos limites (2 inválido, 3 válido, 100 válido, 101 inválido)', () => {
    const erro = 'Nome deve ter entre 3 e 100 caracteres';
    assert.ok(validarProduto({ ...produtoValido(), nome: 'ab' }).includes(erro));
    assert.ok(!validarProduto({ ...produtoValido(), nome: 'abc' }).includes(erro));
    assert.ok(!validarProduto({ ...produtoValido(), nome: 'a'.repeat(100) }).includes(erro));
    assert.ok(validarProduto({ ...produtoValido(), nome: 'a'.repeat(101) }).includes(erro));
  });

  it('valida o formato do SKU', () => {
    for (const sku of ['tec-001', 'TEC001', 'TE-001', 'TEC-01']) {
      assert.ok(
        validarProduto({ ...produtoValido(), sku }).includes('SKU deve seguir o formato AAA-000'),
        `SKU ${sku} deveria ser inválido`
      );
    }
  });

  it('rejeita preço zero, negativo, texto e com mais de 2 casas decimais', () => {
    assert.ok(validarProduto({ ...produtoValido(), preco: 0 }).includes('Preço deve ser maior que zero'));
    assert.ok(validarProduto({ ...produtoValido(), preco: -1 }).includes('Preço deve ser maior que zero'));
    assert.ok(validarProduto({ ...produtoValido(), preco: '10' }).includes('Preço deve ser um número'));
    assert.ok(validarProduto({ ...produtoValido(), preco: 10.999 }).includes('Preço deve ter no máximo 2 casas decimais'));
  });

  it('aceita preço mínimo de 0,01', () => {
    assert.deepEqual(validarProduto({ ...produtoValido(), preco: 0.01 }), []);
  });

  it('rejeita estoque negativo ou decimal e aceita zero', () => {
    assert.ok(validarProduto({ ...produtoValido(), estoque: -1 }).includes('Estoque não pode ser negativo'));
    assert.ok(validarProduto({ ...produtoValido(), estoque: 1.5 }).includes('Estoque deve ser um número inteiro'));
    assert.deepEqual(validarProduto({ ...produtoValido(), estoque: 0 }), []);
  });

  it('retorna todos os erros de uma vez', () => {
    assert.equal(validarProduto({}).length, 4);
  });
});
