# language: pt
Funcionalidade: Cadastro de produtos
  Como administrador
  Quero cadastrar, buscar e excluir produtos
  Para manter o catálogo e o estoque atualizados

  Contexto:
    Dado que estou autenticado na tela de produtos

  Cenário: Cadastro com dados válidos
    Quando cadastro o produto "Headset Gamer" com SKU "HED-001", preço 199,90 e estoque 5
    Então vejo a mensagem "Produto HED-001 cadastrado com sucesso"
    E o produto aparece na lista
    E o produto está gravado no banco de dados

  Esquema do Cenário: Validação dos campos
    Quando tento cadastrar um produto com <campo> igual a "<valor>"
    Então vejo a mensagem de erro "<mensagem>"
    E nenhum produto novo é gravado no banco

    Exemplos:
      | campo   | valor | mensagem                                  |
      | nome    | ab    | Nome deve ter entre 3 e 100 caracteres    |
      | sku     | HED1  | SKU deve seguir o formato AAA-000         |
      | preço   | 0     | Preço deve ser maior que zero             |
      | estoque | -1    | Estoque não pode ser negativo             |

  Cenário: SKU duplicado
    Quando cadastro um produto com o SKU "TEC-001", que já existe
    Então vejo a mensagem "SKU TEC-001 já cadastrado"

  Cenário: Exclusão de produto com pedido
    Dado que o produto "TEC-001" possui um pedido
    Quando tento excluir o produto "TEC-001"
    Então vejo a mensagem "Produto possui pedidos e não pode ser excluído"
