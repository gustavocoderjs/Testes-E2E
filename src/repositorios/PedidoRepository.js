const { calcularPedido } = require('../regras/pedido');

/**
 * Repository de pedidos. A criação do pedido roda em TRANSAÇÃO:
 * ou grava o pedido, os itens e a baixa de estoque juntos, ou não grava nada.
 */
class PedidoRepository {
  constructor(db, produtoRepository) {
    this.db = db;
    this.produtos = produtoRepository;
  }

  criar(itens) {
    this.db.exec('BEGIN');
    try {
      const ids = Array.isArray(itens) ? itens.map((i) => i?.produtoId).filter(Number.isInteger) : [];
      const calculado = calcularPedido(itens, this.produtos.buscarPorIds(ids));

      const { lastInsertRowid } = this.db
        .prepare('INSERT INTO pedidos (subtotal, percentual_desconto, desconto, total) VALUES (?, ?, ?, ?)')
        .run(calculado.subtotal, calculado.percentualDesconto, calculado.desconto, calculado.total);
      const pedidoId = Number(lastInsertRowid);

      const inserirItem = this.db.prepare(
        'INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, preco_unitario) VALUES (?, ?, ?, ?)'
      );
      for (const item of calculado.itens) {
        inserirItem.run(pedidoId, item.produtoId, item.quantidade, item.precoUnitario);
        this.produtos.baixarEstoque(item.produtoId, item.quantidade);
      }

      this.db.exec('COMMIT');
      return { id: pedidoId, ...calculado };
    } catch (erro) {
      this.db.exec('ROLLBACK');
      throw erro;
    }
  }

  buscarPorId(id) {
    const pedido = this.db
      .prepare('SELECT id, subtotal, percentual_desconto AS percentualDesconto, desconto, total, criado_em AS criadoEm FROM pedidos WHERE id = ?')
      .get(id);
    if (!pedido) return undefined;
    pedido.itens = this.db
      .prepare(
        `SELECT i.produto_id AS produtoId, p.nome, i.quantidade, i.preco_unitario AS precoUnitario
         FROM itens_pedido i JOIN produtos p ON p.id = i.produto_id
         WHERE i.pedido_id = ?`
      )
      .all(id);
    return pedido;
  }
}

module.exports = PedidoRepository;
