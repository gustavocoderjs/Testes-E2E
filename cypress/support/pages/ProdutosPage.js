import BasePage from './BasePage';

class ProdutosPage extends BasePage {
  constructor() {
    super('/produtos');
  }

  // ---------- cadastro ----------
  preencherFormulario({ nome, sku, preco, estoque }) {
    return this.preencher('input-nome', nome)
      .preencher('input-sku', sku)
      .preencher('input-preco', preco)
      .preencher('input-estoque', estoque);
  }

  salvar() {
    this.elemento('botao-salvar').click();
    return this;
  }

  cadastrar(produto) {
    return this.preencherFormulario(produto).salvar();
  }

  mensagemProduto() {
    return this.elemento('mensagem-produto');
  }

  // ---------- lista ----------
  buscar(termo) {
    this.elemento('input-busca').clear().type(termo);
    return this;
  }

  linhas() {
    return this.elemento('linha-produto');
  }

  linhaDoProduto(sku) {
    return cy.get(`[data-cy="linha-produto"][data-sku="${sku}"]`);
  }

  excluir(sku) {
    this.linhaDoProduto(sku).find('[data-cy="botao-excluir"]').click();
    return this;
  }

  // ---------- pedido ----------
  fazerPedido(sku, quantidade) {
    this.elemento('select-produto')
      .contains('option', sku)
      .invoke('val')
      .then((valor) => this.elemento('select-produto').select(valor));
    this.preencher('input-quantidade', quantidade);
    this.elemento('botao-finalizar-pedido').click();
    return this;
  }

  mensagemPedido() {
    return this.elemento('mensagem-pedido');
  }

  resumoPedido() {
    return this.elemento('resumo-pedido');
  }
}

export default new ProdutosPage();
