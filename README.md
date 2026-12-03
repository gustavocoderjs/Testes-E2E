# Testes E2E com Cypress – Mini ERP

Projeto de portfólio em **Qualidade de Software**. Uma aplicação simples de gestão de produtos e pedidos (Mini ERP) é testada em quatro níveis: **unitário (TDD), API, integração e ponta a ponta (E2E)**, com Cypress, SQL, Page Objects e integração contínua no GitHub Actions.

![Node](https://img.shields.io/badge/Node.js-22.13%2B-339933?logo=node.js&logoColor=white)
![Cypress](https://img.shields.io/badge/Cypress-E2E%20%7C%20API-17202C?logo=cypress&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)

## O que este projeto demonstra

| Competência | Onde ver |
| --- | --- |
| Plano de testes, técnicas de teste e rastreabilidade com regras de negócio | [`docs/plano-de-testes.md`](docs/plano-de-testes.md) |
| BDD (cenários em Gherkin) | [`docs/features`](docs/features) |
| TDD (regras escritas a partir dos testes) | [`tests/unit`](tests/unit) → [`src/regras`](src/regras) |
| Automação de **API** (status, contrato, testes orientados a dados) | [`cypress/e2e/api`](cypress/e2e/api) |
| Automação de **integração** (UI → API → banco com SQL, `cy.intercept`) | [`cypress/e2e/integracao`](cypress/e2e/integracao) |
| Automação **E2E** (jornadas do usuário, responsividade, acessibilidade básica) | [`cypress/e2e/e2e`](cypress/e2e/e2e) |
| Orientação a objetos e design patterns (Page Object, Repository, herança) | [`cypress/support/pages`](cypress/support/pages), [`src/repositorios`](src/repositorios) |
| SQL (validação de dados, JOIN, agregações) | [`docs/consultas-sql.md`](docs/consultas-sql.md), [`database`](database) |
| Bugs não triviais encontrados pelos testes | [`docs/bugs-encontrados.md`](docs/bugs-encontrados.md) |
| Git e CI (GitHub Actions, template de bug) | [`.github`](.github) |

## A aplicação testada

O Mini ERP foi criado para este projeto, com poucas dependências e regras de negócio que geram bons cenários de teste:

- **Login** com token e rotas protegidas.
- **Produtos:** cadastro com validações (SKU único no formato `AAA-000`, preço com 2 casas, estoque inteiro), busca e exclusão.
- **Pedidos:** desconto progressivo (0%, 5% a partir de R$ 500, 10% a partir de R$ 1.000), baixa de estoque em **transação** e bloqueio de venda sem estoque.

Ela usa apenas módulos nativos do Node (`node:http` e `node:sqlite`). Não tem framework nem driver de banco para instalar.

## Como executar

Pré-requisito: **Node.js 22.13 ou superior** (`node -v`).

```bash
npm install
npx cypress install   # baixa o executável do Cypress (o npm 11+ não roda esse passo sozinho)

# Testes unitários (TDD)
npm run test:unit

# Sobe a aplicação em modo de teste e roda toda a suíte Cypress em modo headless
npm run test:e2e

# Tudo de uma vez
npm test
```

Para ver os testes rodando na interface do Cypress:

```bash
npm run start:test      # terminal 1: aplicação em http://localhost:3000
npm run cy:open         # terminal 2: escolha "E2E Testing"
```

Para usar a aplicação manualmente: `npm start` e acesse http://localhost:3000 com `admin@minierp.com` / `Senha@123`.

## Estrutura

```
├── src/                     # Aplicação alvo
│   ├── regras/              # Regras de negócio puras (alvo do TDD)
│   ├── repositorios/        # Repository Pattern: todo o SQL fica aqui
│   ├── db.js                # Conexão SQLite, schema e massa de dados
│   └── server.js            # API REST + arquivos estáticos
├── public/                  # Front-end (HTML, CSS e JS puro, seletores data-cy)
├── database/                # schema.sql e seed.sql
├── tests/unit/              # Testes unitários (node:test)
├── cypress/
│   ├── e2e/api/             # Testes de API
│   ├── e2e/integracao/      # UI + API + banco / cy.intercept
│   ├── e2e/e2e/             # Jornadas completas do usuário
│   ├── fixtures/            # Massa de dados dos testes
│   └── support/
│       ├── commands.js      # Comandos customizados (login programático, api, SQL)
│       └── pages/           # Page Objects (BasePage -> LoginPage, ProdutosPage)
├── scripts/e2e.js           # Sobe a aplicação, roda o Cypress e encerra o servidor
├── docs/                    # Plano de testes, BDD, SQL e bugs encontrados
└── .github/                 # CI e template de bug
```

## Boas práticas aplicadas

- **Testes independentes:** o banco é restaurado antes de cada teste (`POST /api/test/reset`, disponível só no modo de teste).
- **Seletores estáveis:** `data-cy` em vez de classes CSS ou textos.
- **Login programático:** os testes que não são de login autenticam pela API, o que deixa a suíte mais rápida e estável.
- **Sem esperas fixas:** nada de `cy.wait(3000)`. As esperas usam aliases de `cy.intercept` e o retry automático das assertivas.
- **Validação em camadas:** a mesma regra (ex.: baixa de estoque) é conferida na tela, na resposta da API e no banco.
- **Testes orientados a dados:** cenários parametrizados para validações e valores limite.
- **Cálculo em centavos:** evita o clássico erro de ponto flutuante (`0.1 + 0.2`), coberto por teste unitário.

## Cobertura

| Nível | Ferramenta | Testes |
| --- | --- | --- |
| Unitário | node:test | 19 |
| API | Cypress (`cy.request`) | 35 |
| Integração | Cypress (`cy.task` + SQL, `cy.intercept`) | 11 |
| E2E | Cypress (Page Objects) | 18 |

---

Desenvolvido por **Gustavo Cordeiro de Souza** · [LinkedIn](https://www.linkedin.com/in/gustavo-c-950207208/)
