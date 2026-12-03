# language: pt
Funcionalidade: Pedidos com desconto progressivo
  Como administrador
  Quero registrar pedidos que calculem descontos e baixem o estoque
  Para vender sem erros de cobrança ou de estoque

  Contexto:
    Dado que estou autenticado

  Esquema do Cenário: Faixas de desconto (valores limite)
    Quando faço um pedido com subtotal de <subtotal>
    Então o desconto aplicado é de <percentual>
    E o total é <total>

    Exemplos:
      | subtotal     | percentual | total       |
      | R$ 499,99    | 0%         | R$ 499,99   |
      | R$ 500,00    | 5%         | R$ 475,00   |
      | R$ 999,99    | 5%         | R$ 949,99   |
      | R$ 1.000,00  | 10%        | R$ 900,00   |

  Cenário: Pedido baixa o estoque
    Dado que o produto "TEC-001" tem 10 unidades em estoque
    Quando faço um pedido de 2 unidades de "TEC-001"
    Então o estoque de "TEC-001" passa a ser 8

  Cenário: Pedido acima do estoque
    Dado que o produto "MON-001" tem 3 unidades em estoque
    Quando faço um pedido de 5 unidades de "MON-001"
    Então vejo a mensagem "Estoque insuficiente para "Monitor 24 pol" (disponível: 3)"
    E o estoque de "MON-001" continua 3

  Cenário: Pedido parcialmente inválido não grava nada
    Quando faço um pedido com 1 unidade de "TEC-001" e 10 unidades de "MON-001"
    Então o pedido é recusado
    E nenhum pedido é gravado no banco
    E o estoque de "TEC-001" continua 10
