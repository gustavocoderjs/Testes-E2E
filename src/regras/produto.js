/**
 * Regras de validação de produto.
 * Funções puras (sem banco, sem HTTP): fáceis de testar com TDD.
 */

const FORMATO_SKU = /^[A-Z]{3}-\d{3}$/;

function temNoMaximoDuasCasas(valor) {
  return Math.round(valor * 100) / 100 === valor;
}

/**
 * Valida os dados de um produto.
 * @param {object} dados - { nome, sku, preco, estoque }
 * @returns {string[]} lista de mensagens de erro (vazia = válido)
 */
function validarProduto(dados = {}) {
  const erros = [];
  const nome = typeof dados.nome === 'string' ? dados.nome.trim() : '';

  if (!nome) {
    erros.push('Nome é obrigatório');
  } else if (nome.length < 3 || nome.length > 100) {
    erros.push('Nome deve ter entre 3 e 100 caracteres');
  }

  if (!dados.sku) {
    erros.push('SKU é obrigatório');
  } else if (!FORMATO_SKU.test(dados.sku)) {
    erros.push('SKU deve seguir o formato AAA-000');
  }

  if (typeof dados.preco !== 'number' || Number.isNaN(dados.preco)) {
    erros.push('Preço deve ser um número');
  } else if (dados.preco <= 0) {
    erros.push('Preço deve ser maior que zero');
  } else if (!temNoMaximoDuasCasas(dados.preco)) {
    erros.push('Preço deve ter no máximo 2 casas decimais');
  }

  if (!Number.isInteger(dados.estoque)) {
    erros.push('Estoque deve ser um número inteiro');
  } else if (dados.estoque < 0) {
    erros.push('Estoque não pode ser negativo');
  }

  return erros;
}

module.exports = { validarProduto, FORMATO_SKU };
