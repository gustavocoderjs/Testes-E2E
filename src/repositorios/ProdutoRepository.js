/**
 * Repository Pattern: concentra todo o SQL de produtos em uma classe,
 * isolando o acesso a dados das regras de negócio e das rotas HTTP.
 */
class ProdutoRepository {
  constructor(db) {
    this.db = db;
  }

  listar(busca = '') {
    const termo = `%${busca.trim()}%`;
    return this.db
      .prepare(
        `SELECT id, nome, sku, preco, estoque FROM produtos
         WHERE nome LIKE ? OR sku LIKE ?
         ORDER BY nome`
      )
      .all(termo, termo);
  }

  buscarPorId(id) {
    return this.db.prepare('SELECT id, nome, sku, preco, estoque FROM produtos WHERE id = ?').get(id);
  }

  buscarPorIds(ids) {
    if (ids.length === 0) return new Map();
    const marcadores = ids.map(() => '?').join(',');
    const linhas = this.db
      .prepare(`SELECT id, nome, sku, preco, estoque FROM produtos WHERE id IN (${marcadores})`)
      .all(...ids);
    return new Map(linhas.map((p) => [p.id, p]));
  }

  skuEmUso(sku, ignorarId = null) {
    const linha = this.db.prepare('SELECT id FROM produtos WHERE sku = ? AND id IS NOT ?').get(sku, ignorarId);
    return Boolean(linha);
  }

  criar({ nome, sku, preco, estoque }) {
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO produtos (nome, sku, preco, estoque) VALUES (?, ?, ?, ?)')
      .run(nome.trim(), sku, preco, estoque);
    return this.buscarPorId(Number(lastInsertRowid));
  }

  atualizar(id, { nome, sku, preco, estoque }) {
    this.db
      .prepare('UPDATE produtos SET nome = ?, sku = ?, preco = ?, estoque = ? WHERE id = ?')
      .run(nome.trim(), sku, preco, estoque, id);
    return this.buscarPorId(id);
  }

  possuiPedidos(id) {
    return Boolean(this.db.prepare('SELECT 1 FROM itens_pedido WHERE produto_id = ? LIMIT 1').get(id));
  }

  remover(id) {
    return this.db.prepare('DELETE FROM produtos WHERE id = ?').run(id).changes > 0;
  }

  baixarEstoque(id, quantidade) {
    this.db.prepare('UPDATE produtos SET estoque = estoque - ? WHERE id = ?').run(quantidade, id);
  }
}

module.exports = ProdutoRepository;
