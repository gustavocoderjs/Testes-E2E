# Plano de Testes – Mini ERP

## 1. Objetivo

Garantir que as funcionalidades críticas do Mini ERP (autenticação, cadastro de produtos e pedidos com controle de estoque) funcionem conforme as regras de negócio, com testes automatizados em quatro níveis: unitário, API, integração e ponta a ponta (E2E).

## 2. Escopo

| Dentro do escopo | Fora do escopo |
| --- | --- |
| Login, logout e proteção de rotas | Testes de carga e performance |
| CRUD de produtos e validações | Testes de segurança aprofundados (pentest) |
| Pedidos, faixas de desconto e baixa de estoque | Compatibilidade entre navegadores além do Chrome/Electron |
| Persistência no banco (SQLite) | Recuperação de senha (funcionalidade inexistente) |
| Responsividade (celular e tablet) e acessibilidade básica | |

## 3. Regras de negócio testadas

| ID | Regra |
| --- | --- |
| RN01 | Apenas usuários autenticados acessam produtos e pedidos |
| RN02 | Nome do produto: obrigatório, de 3 a 100 caracteres |
| RN03 | SKU obrigatório, no formato `AAA-000`, único e salvo em maiúsculas |
| RN04 | Preço maior que zero, com no máximo 2 casas decimais |
| RN05 | Estoque inteiro e maior ou igual a zero |
| RN06 | Desconto: 0% abaixo de R$ 500; 5% de R$ 500,00 a R$ 999,99; 10% a partir de R$ 1.000,00 |
| RN07 | Pedido não pode ultrapassar o estoque e não pode repetir o mesmo produto |
| RN08 | Pedido aprovado baixa o estoque; pedido recusado não altera nada (transação) |
| RN09 | Produto com pedido não pode ser excluído |

## 4. Estratégia (pirâmide de testes)

```
            /\        E2E (Cypress)          -> jornadas do usuário na tela
           /  \       Integração (Cypress)   -> UI + API + banco (SQL) e cy.intercept
          /    \      API (Cypress)          -> contrato, status HTTP e regras
         /______\     Unitário (node:test)   -> regras de negócio puras (TDD)
```

- **Unitário (TDD):** as regras de `src/regras` foram especificadas primeiro nos testes (red → green → refactor).
- **API:** `cy.request` valida status, contrato do JSON e mensagens de erro, usando testes orientados a dados.
- **Integração:** uma ação na UI ou na API é conferida diretamente no banco com SQL (`cy.task`). O `cy.intercept` simula erro 500, lentidão, lista vazia e sessão expirada.
- **E2E:** jornadas completas pela interface usando Page Objects.

### Técnicas de teste aplicadas

- **Particionamento de equivalência:** classes válidas e inválidas de nome, SKU, preço e estoque.
- **Análise de valor limite:** R$ 499,99 / 500,00 / 999,99 / 1.000,00; nome com 2, 3, 100 e 101 caracteres; quantidade igual ao estoque e estoque + 1.
- **Tabela de decisão:** combinações de itens no pedido (válido, inexistente, repetido, sem estoque).
- **Teste negativo e de robustez:** JSON malformado, token falso, HTML no nome (XSS).

## 5. Casos de teste

| ID | Nível | Cenário | Regra | Prioridade |
| --- | --- | --- | --- | --- |
| CT-API-01 a 06 | API | Login válido/inválido, campos obrigatórios, token, logout | RN01 | Alta |
| CT-API-10 a 11 | API | Listagem, contrato e busca | – | Média |
| CT-API-12 a 13 | API | Criação de produto e SKU duplicado | RN03 | Alta |
| CT-API-14 | API | Validações de produto (7 variações) | RN02–RN05 | Alta |
| CT-API-15 | API | JSON malformado não derruba o servidor | – | Média |
| CT-API-16 a 19 | API | Atualizar, excluir, excluir com pedido | RN03, RN09 | Alta |
| CT-API-20 a 22 | API | Faixas de desconto (valores limite) | RN06 | Alta |
| CT-API-23 a 25 | API | Estoque insuficiente, entradas inválidas, consulta | RN07 | Alta |
| CT-INT-01 a 03 | Integração | Cadastro e exclusão pela UI conferidos no banco | RN03, RN08 | Alta |
| CT-INT-10 a 12 | Integração | Baixa de estoque, rollback, estoque nunca negativo | RN08 | Crítica |
| CT-INT-20 a 24 | Integração | Erro 500, lentidão, lista vazia, 401, busca com debounce | RN01 | Média |
| CT-E2E-01 a 05 | E2E | Login, logout e redirecionamentos | RN01 | Alta |
| CT-E2E-10 a 18 | E2E | Produtos: cadastro, validação, busca, exclusão, XSS, acessibilidade | RN02–RN05 | Alta |
| CT-E2E-20 a 22 | E2E | Jornada completa de pedido, erro de estoque, responsividade | RN06–RN08 | Crítica |

Os cenários em linguagem de negócio (BDD/Gherkin) estão em [`docs/features`](features).

## 6. Ambiente e dados

- Aplicação em modo de teste (`npm run start:test`) com banco próprio (`data/app-test.db`).
- Antes de **cada** teste, `POST /api/test/reset` restaura a massa inicial: os testes são independentes e podem rodar em qualquer ordem.
- Massa inicial: usuário `admin@minierp.com` e 3 produtos (`TEC-001`, `MOU-001`, `MON-001`).

## 7. Critérios de entrada e saída

- **Entrada:** aplicação sobe sem erros e o `/health` responde 200.
- **Saída:** 100% dos testes de prioridade Crítica e Alta passando e nenhum bug Crítico aberto.

## 8. Riscos

| Risco | Mitigação |
| --- | --- |
| Testes dependentes entre si | Reset do banco antes de cada teste |
| Testes instáveis por tempo de resposta | Assertivas com retry automático do Cypress, sem `cy.wait(ms)` fixo |
| Seletores quebrando com mudança de layout | Seletores dedicados `data-cy` |
