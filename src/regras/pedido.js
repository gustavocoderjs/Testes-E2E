/**
 * Regras de negócio do pedido.
 *
 * Os valores são calculados em CENTAVOS (inteiros) para evitar erros de
 * ponto flutuante do JavaScript (ex.: 0.1 + 0.2 = 0.30000000000000004).
 *
 * Faixas de desconto sobre o subtotal:
 *   - até R$ 499,99      -> sem desconto
 *   - R$ 500,00 a 999,99 -> 5%
 *   - a partir de R$ 1.000,00 -> 10%
 */

class ErroRegraNegocio extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.name = 'ErroRegraNegocio';
    this.status = status;
  }
}

const paraCentavos = (reais) => Math.round(reais * 100);
const paraReais = (centavos) => centavos / 100;

function percentualDesconto(subtotalCentavos) {
  if (subtotalCentavos >= 100000) return 10;
  if (subtotalCentavos >= 50000) return 5;
  return 0;
}

/**
 * Valida a estrutura dos itens enviados pelo cliente.
 * @param {Array<{produtoId:number, quantidade:number}>} itens
 */
function validarItens(itens) {
  if (!Array.isArray(itens) || itens.length === 0) {
    throw new ErroRegraNegocio('O pedido deve ter pelo menos 1 item');
  }
  const vistos = new Set();
  for (const item of itens) {
    if (!Number.isInteger(item?.produtoId)) {
      throw new ErroRegraNegocio('produtoId deve ser um número inteiro');
    }
    if (!Number.isInteger(item.quantidade) || item.quantidade < 1) {
      throw new ErroRegraNegocio('Quantidade deve ser um número inteiro maior que zero');
    }
    if (vistos.has(item.produtoId)) {
      throw new ErroRegraNegocio(`Produto ${item.produtoId} repetido no pedido`);
    }
    vistos.add(item.produtoId);
  }
}

/**
 * Calcula o pedido a partir dos itens e dos produtos cadastrados.
 * @param {Array<{produtoId:number, quantidade:number}>} itens
 * @param {Map<number, {id:number, nome:string, preco:number, estoque:number}>} produtos
 * @returns {{itens:Array, subtotal:number, percentualDesconto:number, desconto:number, total:number}}
 */
function calcularPedido(itens, produtos) {
  validarItens(itens);

  let subtotalCentavos = 0;
  const itensCalculados = itens.map(({ produtoId, quantidade }) => {
    const produto = produtos.get(produtoId);
    if (!produto) {
      throw new ErroRegraNegocio(`Produto ${produtoId} não encontrado`);
    }
    if (quantidade > produto.estoque) {
      throw new ErroRegraNegocio(
        `Estoque insuficiente para "${produto.nome}" (disponível: ${produto.estoque})`,
        422
      );
    }
    const precoCentavos = paraCentavos(produto.preco);
    const totalItemCentavos = precoCentavos * quantidade;
    subtotalCentavos += totalItemCentavos;
    return {
      produtoId,
      nome: produto.nome,
      quantidade,
      precoUnitario: paraReais(precoCentavos),
      totalItem: paraReais(totalItemCentavos),
    };
  });

  const percentual = percentualDesconto(subtotalCentavos);
  const descontoCentavos = Math.round((subtotalCentavos * percentual) / 100);

  return {
    itens: itensCalculados,
    subtotal: paraReais(subtotalCentavos),
    percentualDesconto: percentual,
    desconto: paraReais(descontoCentavos),
    total: paraReais(subtotalCentavos - descontoCentavos),
  };
}

module.exports = { calcularPedido, percentualDesconto, validarItens, ErroRegraNegocio };
