# Consultas SQL usadas na validação

Os testes de integração usam `cy.task('consultarBanco')` para conferir no banco o que a tela ou a API fizeram. Por segurança, a task aceita **apenas `SELECT`**.

Para rodar as consultas manualmente, abra `data/app-test.db` em qualquer cliente SQLite (DB Browser for SQLite, extensão SQLite do VS Code, DBeaver).

## Produto gravado com os dados corretos

```sql
SELECT nome, sku, preco, estoque
  FROM produtos
 WHERE sku = 'HED-001';
```

## Itens do pedido com o estoque resultante (JOIN)

```sql
SELECT p.sku, i.quantidade, i.preco_unitario, p.estoque
  FROM itens_pedido i
  JOIN produtos p ON p.id = i.produto_id
 WHERE i.pedido_id = 1
 ORDER BY p.sku;
```

## Garantia de consistência: nenhum estoque negativo

```sql
SELECT COUNT(*) AS negativos
  FROM produtos
 WHERE estoque < 0;
```

## Pedido recusado não deixou registros (rollback)

```sql
SELECT (SELECT COUNT(*) FROM pedidos)      AS pedidos,
       (SELECT COUNT(*) FROM itens_pedido) AS itens;
```

## Consultas de análise (exploração da massa de dados)

```sql
-- Quantidade vendida e faturamento por produto
SELECT p.sku,
       p.nome,
       SUM(i.quantidade)                    AS unidades_vendidas,
       SUM(i.quantidade * i.preco_unitario) AS faturamento_bruto
  FROM produtos p
  LEFT JOIN itens_pedido i ON i.produto_id = p.id
 GROUP BY p.id
 ORDER BY faturamento_bruto DESC;

-- Produtos com estoque baixo (até 3 unidades)
SELECT sku, nome, estoque
  FROM produtos
 WHERE estoque <= 3
 ORDER BY estoque;

-- Conferência do total gravado no pedido x soma dos itens
SELECT pe.id,
       pe.subtotal,
       SUM(i.quantidade * i.preco_unitario) AS soma_itens,
       ROUND(pe.subtotal - SUM(i.quantidade * i.preco_unitario), 2) AS diferenca
  FROM pedidos pe
  JOIN itens_pedido i ON i.pedido_id = pe.id
 GROUP BY pe.id
HAVING diferenca <> 0;   -- deve retornar vazio
```
