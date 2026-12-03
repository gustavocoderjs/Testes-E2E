# Bugs encontrados durante a execução dos testes

Registro dos defeitos encontrados ao rodar a suíte contra a aplicação e de como cada um foi corrigido.

---

## BUG-01 – Resumo do pedido não era exibido após um pedido aprovado

| Campo | Detalhe |
| --- | --- |
| Severidade | Alta (o usuário não vê o total cobrado) |
| Tela | Produtos > Novo pedido |
| Teste que detectou | CT-E2E-20 (jornada completa de pedido) |

**Passos para reproduzir**

1. Fazer login.
2. Em "Novo pedido", escolher um produto e uma quantidade válida.
3. Clicar em "Finalizar pedido".

**Resultado esperado:** mensagem de sucesso e resumo com subtotal, desconto e total.

**Resultado obtido:** o pedido era gravado, mas o resumo ficava vazio e o console mostrava `Cannot set properties of null (setting 'textContent')`.

**Causa:** o JavaScript buscava os campos do resumo por `id`, mas no HTML eles só tinham o atributo `data-cy`.

**Correção:** adição dos `id` nos elementos `<dd>` do resumo.

---

## BUG-02 – Resumo do pedido continuava visível depois de um pedido recusado

| Campo | Detalhe |
| --- | --- |
| Severidade | Média (informação desatualizada na tela pode confundir o usuário) |
| Tela | Produtos > Novo pedido |
| Teste que detectou | CT-E2E-21 (pedido acima do estoque) |

**Resultado esperado:** ao recusar o pedido, o resumo do pedido anterior some.

**Resultado obtido:** o resumo antigo continuava na tela ao lado da mensagem de erro.

**Causa (não trivial):** o código aplicava o atributo `hidden` corretamente, mas a regra CSS `.resumo { display: grid }` tem prioridade sobre o estilo padrão do navegador para `[hidden]`, e o elemento nunca era ocultado.

**Correção:** regra global `[hidden] { display: none !important; }` no CSS.

---

## Melhorias de usabilidade identificadas

- **Tabela estourava o cartão em telas estreitas:** o botão "Excluir" ficava para fora da borda. Foram adicionados rolagem horizontal e `nowrap` em SKU e preço.
- **Produto escolhido no pedido voltava para o primeiro da lista** sempre que a lista era recarregada (após cadastrar, excluir ou buscar). A seleção atual passou a ser mantida.
