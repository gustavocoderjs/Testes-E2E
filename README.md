# Testes E2E com Cypress 🧪

Projeto prático para **demonstrar conhecimentos em Qualidade de Software e automação de testes**, do teste unitário à jornada completa do usuário.

Uma aplicação simples de gestão de produtos e pedidos (**Mini ERP**) é testada em quatro camadas. Primeiro vêm os **testes unitários** das regras de negócio, escritos com **TDD**. Depois, os **testes de API** e os **testes de integração**, que conferem no banco de dados (**SQL**) o que a tela e a API fizeram. Por fim, os **testes ponta a ponta (E2E)** com **Cypress**, que simulam o usuário real no navegador.

---

## 📚 Sumário

- [Proposta do projeto](#-proposta-do-projeto)
- [Etapas do processo de QA](#-etapas-do-processo-de-qa)
- [A aplicação testada](#-a-aplicação-testada)
- [Trilha de testes](#-trilha-de-testes)
  - [Nível 1 — Unitário](#nível-1--unitário-regras-de-negócio-com-tdd)
  - [Nível 2 — API](#nível-2--api-contrato-status-e-regras)
  - [Nível 3 — Integração](#nível-3--integração-ui-api-e-banco-de-dados)
  - [Nível 4 — E2E](#nível-4--e2e-jornadas-do-usuário)
- [Bugs encontrados](#-bugs-encontrados)
- [Estrutura do repositório](#-estrutura-do-repositório)
- [Como executar](#-como-executar)
- [Glossário rápido](#-glossário-rápido)
- [Referências](#-referências)

---

## 🎯 Proposta do projeto

Este repositório é um **projeto de portfólio** de QA. Ele mostra como planejar, automatizar e documentar testes de uma aplicação, com as práticas usadas no dia a dia de um time de tecnologia.

### O que significa "testar em camadas"?

Cada camada verifica a aplicação por um ângulo diferente e usa o que foi garantido na anterior:

1. **Unitário: as regras estão certas?** Testar as funções de regra de negócio isoladas, sem banco e sem tela: validação de produto, faixas de desconto e controle de estoque. São os testes mais rápidos e foram escritos **antes** do código (TDD).
2. **API: o servidor responde como combinado?** Chamar as rotas HTTP direto e verificar o **status**, o **formato do JSON** e as **mensagens de erro**, inclusive com entradas inválidas.
3. **Integração: as partes conversam bem?** Fazer uma ação na tela ou na API e conferir o resultado **direto no banco com SQL**. Também simular respostas difíceis de reproduzir, como erro 500, lentidão e sessão expirada.
4. **E2E: o usuário consegue fazer o que precisa?** Percorrer a aplicação como uma pessoa faria: entrar, cadastrar um produto, fazer um pedido e ver o estoque baixar, no computador e no celular.

O projeto também traz **plano de testes**, **cenários BDD** em Gherkin, **consultas SQL** de validação e **integração contínua** no GitHub Actions.

---

## 🔄 Etapas do processo de QA

O projeto segue, na prática, o fluxo de trabalho de um analista de qualidade:

```
Planejamento → Casos de teste (BDD) → Automação → Execução → Registro de bugs → Integração contínua
```

| Etapa | O que envolve | Onde ver |
|-------|---------------|----------|
| **Planejamento** | Escopo, regras de negócio, estratégia, riscos e critérios de saída | [plano-de-testes.md](docs/plano-de-testes.md) |
| **Casos de teste** | Cenários em linguagem de negócio (Dado / Quando / Então) | [docs/features](docs/features) |
| **Automação** | Scripts de teste unitário, de API, de integração e E2E | [tests/unit](tests/unit), [cypress/e2e](cypress/e2e) |
| **Execução** | Rodar a suíte local ou na pipeline, com banco restaurado a cada teste | [scripts/e2e.js](scripts/e2e.js) |
| **Registro de bugs** | Passos para reproduzir, esperado x obtido, causa e correção | [bugs-encontrados.md](docs/bugs-encontrados.md) |
| **Integração contínua** | Testes rodando a cada push no GitHub | [.github/workflows](.github/workflows) |

> 💡 No **TDD** (*Test Driven Development*) o teste é escrito antes do código: primeiro ele falha (red), depois o código o faz passar (green) e por fim o código é melhorado (refactor). No **BDD** (*Behavior Driven Development*) o comportamento é descrito em linguagem de negócio, que todo o time entende.
>
> 💡 A **pirâmide de testes** recomenda muitos testes rápidos na base (unitários e de API) e menos testes no topo (E2E), que são mais lentos e mais caros de manter.

---

## 🏪 A aplicação testada

O **Mini ERP** foi criado para este projeto. Ele tem poucas dependências e regras de negócio que geram bons cenários de teste:

| Regra | Descrição |
|-------|-----------|
| **Login** | Apenas usuários autenticados acessam produtos e pedidos |
| **Cadastro de produto** | Nome de 3 a 100 caracteres, SKU único no formato `AAA-000`, preço com até 2 casas e estoque inteiro |
| **Desconto progressivo** | 0% abaixo de R$ 500; 5% de R$ 500,00 a R$ 999,99; 10% a partir de R$ 1.000,00 |
| **Estoque** | O pedido não pode passar do estoque; se for recusado, nada é gravado (transação) |
| **Exclusão** | Produto que já tem pedido não pode ser excluído |

A aplicação usa só módulos nativos do Node.js (`node:http` e `node:sqlite`): não há framework nem driver de banco para instalar.

---

## 🧭 Trilha de testes

### Nível 1 — Unitário (regras de negócio com TDD)

| Conceito | Descrição | Arquivo |
|----------|-----------|---------|
| Validação de produto | Campos obrigatórios, formato do SKU e limites de tamanho e valor | [produto.test.js](tests/unit/produto.test.js) |
| Cálculo do pedido | Faixas de desconto, estoque e cálculo em centavos para evitar erro de arredondamento | [pedido.test.js](tests/unit/pedido.test.js) |

**Análise de valor limite, exemplo:**

```javascript
it('5% de desconto exatamente em R$ 500,00', () => {
  const pedido = calcularPedido([{ produtoId: 3, quantidade: 1 }, { produtoId: 5, quantidade: 1 }], produtos);
  assert.equal(pedido.subtotal, 500);
  assert.equal(pedido.total, 475);
});
```

### Nível 2 — API (contrato, status e regras)

| Conceito | Descrição | Arquivo |
|----------|-----------|---------|
| Autenticação | Login válido e inválido, campos obrigatórios, token falso e logout | [auth.api.cy.js](cypress/e2e/api/auth.api.cy.js) |
| Produtos | Listagem, busca, cadastro, SKU duplicado, validações orientadas a dados, edição e exclusão | [produtos.api.cy.js](cypress/e2e/api/produtos.api.cy.js) |
| Pedidos | Faixas de desconto, estoque insuficiente e entradas inválidas | [pedidos.api.cy.js](cypress/e2e/api/pedidos.api.cy.js) |

**Teste de API com Cypress, exemplo:**

```javascript
cy.api({ method: 'POST', url: '/api/produtos', body: { nome: 'Outro', sku: 'TEC-001', preco: 100, estoque: 1 } })
  .then(({ status, body }) => {
    expect(status).to.eq(409);
    expect(body.erro).to.eq('SKU TEC-001 já cadastrado');
  });
```

### Nível 3 — Integração (UI, API e banco de dados)

| Conceito | Descrição | Arquivo |
|----------|-----------|---------|
| Tela x banco | Produto cadastrado ou excluído pela tela é conferido no SQLite | [produtos-banco.cy.js](cypress/e2e/integracao/produtos-banco.cy.js) |
| Pedido x estoque | Baixa de estoque com JOIN, rollback do pedido recusado e estoque nunca negativo | [pedidos-estoque.cy.js](cypress/e2e/integracao/pedidos-estoque.cy.js) |
| Falhas simuladas | Erro 500, lentidão, lista vazia e sessão expirada com `cy.intercept` | [falhas-de-rede.cy.js](cypress/e2e/integracao/falhas-de-rede.cy.js) |

**Validação no banco com SQL, exemplo:**

```javascript
cy.consultarBanco('SELECT COUNT(*) AS negativos FROM produtos WHERE estoque < 0')
  .its('0.negativos')
  .should('eq', 0);
```

### Nível 4 — E2E (jornadas do usuário)

| Conceito | Descrição | Arquivo |
|----------|-----------|---------|
| Login | Entrar, senha errada, campos vazios, acesso sem login e sair | [login.cy.js](cypress/e2e/e2e/login.cy.js) |
| Produtos | Cadastro, validações, busca, exclusão, proteção contra XSS e acessibilidade básica | [produtos.cy.js](cypress/e2e/e2e/produtos.cy.js) |
| Fluxo de pedido | Jornada completa com desconto, erro de estoque e responsividade (celular e tablet) | [fluxo-pedido.cy.js](cypress/e2e/e2e/fluxo-pedido.cy.js) |

**Page Object, exemplo:**

```javascript
loginPage.visitar().login(admin.email, admin.senha);
produtosPage.cadastrar({ nome: 'Cadeira Ergonômica', sku: 'CAD-001', preco: 300, estoque: 4 });
produtosPage.fazerPedido('CAD-001', 2);
```

### 📊 Cobertura

| Camada | Ferramenta | Testes |
|--------|------------|--------|
| Unitário | `node:test` | 19 |
| API | Cypress (`cy.request`) | 35 |
| Integração | Cypress (`cy.task` + SQL, `cy.intercept`) | 11 |
| E2E | Cypress (Page Objects) | 18 |

### 🚧 Próximos tópicos (roadmap)

- [ ] Rodar os cenários `.feature` direto no Cypress com o Cucumber
- [ ] Relatório de execução em HTML (Mochawesome)
- [ ] Auditoria de acessibilidade automatizada (axe-core)
- [ ] Testes de regressão visual
- [ ] Versão da suíte E2E em Playwright, para comparar as ferramentas

---

## 🐞 Bugs encontrados

Rodar os testes contra a aplicação revelou defeitos reais. Eles estão documentados no formato de um relatório de bug, com passos para reproduzir, resultado esperado x obtido, causa e correção:

| Bug | Severidade | Resumo |
|-----|------------|--------|
| **BUG-01** | Alta | O resumo do pedido não aparecia, porque o JavaScript buscava campos por `id` que só tinham `data-cy` |
| **BUG-02** | Média | O resumo antigo continuava visível após um pedido recusado: o CSS `display: grid` anulava o atributo `hidden` |

Detalhes em [bugs-encontrados.md](docs/bugs-encontrados.md).

---

## 📁 Estrutura do repositório

```
Testes-E2E/
├── README.md
├── src/                            # Aplicação alvo (Mini ERP)
│   ├── regras/                     # Regras de negócio puras (alvo do TDD)
│   ├── repositorios/               # Repository Pattern: todo o SQL fica aqui
│   ├── db.js                       # Conexão SQLite, schema e massa de dados
│   └── server.js                   # API REST + arquivos estáticos
├── public/                         # Front-end (HTML, CSS e JS puro, seletores data-cy)
├── database/
│   ├── schema.sql                  # Tabelas
│   └── seed.sql                    # Massa de dados inicial
├── tests/unit/                     # Testes unitários (node:test)
├── cypress/
│   ├── e2e/api/                    # Testes de API
│   ├── e2e/integracao/             # UI + API + banco / cy.intercept
│   ├── e2e/e2e/                    # Jornadas completas do usuário
│   ├── fixtures/                   # Massa de dados dos testes
│   └── support/
│       ├── commands.js             # Comandos customizados (login programático, API, SQL)
│       └── pages/                  # Page Objects (BasePage → LoginPage, ProdutosPage)
├── scripts/e2e.js                  # Sobe a aplicação, roda o Cypress e encerra o servidor
├── docs/
│   ├── plano-de-testes.md          # Plano de testes
│   ├── features/                   # Cenários BDD (Gherkin)
│   ├── consultas-sql.md            # Consultas de validação
│   └── bugs-encontrados.md         # Bugs encontrados e correções
└── .github/                        # GitHub Actions e template de bug
```

---

## ▶️ Como executar

### Pré-requisitos

- [Node.js](https://nodejs.org/) 22.13 ou superior (confira com `node -v`)
- [Git](https://git-scm.com/)

### 1. Clonar o repositório

```sh
git clone https://github.com/gustavocoderjs/Testes-E2E.git
cd Testes-E2E
```

### 2. Instalar as dependências

```sh
npm install
npx cypress install
```

### 3. Rodar os testes

```sh
npm run test:unit    # testes unitários
npm run test:e2e     # sobe a aplicação e roda toda a suíte Cypress
npm test             # tudo de uma vez
```

### 4. Ver os testes rodando na interface do Cypress

```sh
npm run start:test   # terminal 1: aplicação em http://localhost:3000
npm run cy:open      # terminal 2: escolha "E2E Testing"
```

Para usar a aplicação manualmente, rode `npm start` e acesse http://localhost:3000 com `admin@minierp.com` / `Senha@123`.

> ⚠️ No Windows, se o PowerShell mostrar *"a execução de scripts foi desabilitada neste sistema"*, rode uma vez `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`, ou use `npm.cmd` no lugar de `npm`.
>
> ⚠️ O `npx cypress install` é necessário porque as versões recentes do npm não rodam sozinhas o passo que baixa o executável do Cypress.

---

## 📖 Glossário rápido

| Termo | Significado |
|-------|-------------|
| **QA** | *Quality Assurance*: garantia da qualidade do software |
| **E2E** | *End-to-End*: teste da jornada completa, do jeito que o usuário usa |
| **TDD** | Escrever o teste antes do código (red → green → refactor) |
| **BDD** | Descrever o comportamento esperado em linguagem de negócio (Gherkin) |
| **Gherkin** | Linguagem dos cenários BDD, com as palavras Dado, Quando e Então |
| **Page Object** | Classe que representa uma tela e concentra seus seletores e ações |
| **Fixture** | Arquivo com a massa de dados usada pelos testes |
| **Mock / stub** | Resposta simulada, usada no lugar de um serviço real (ex.: `cy.intercept`) |
| **Valor limite** | Técnica que testa os valores exatamente na fronteira de uma regra (ex.: R$ 499,99 e R$ 500,00) |
| **Particionamento de equivalência** | Dividir as entradas em grupos que se comportam igual e testar um valor de cada grupo |
| **Transação / rollback** | Conjunto de operações no banco que é gravado inteiro ou desfeito inteiro |
| **CI** | *Continuous Integration*: rodar build e testes automaticamente a cada alteração no código |

---

## 🔗 Referências

- [Documentação Cypress](https://docs.cypress.io/)
- [Cypress: boas práticas](https://docs.cypress.io/app/core-concepts/best-practices)
- [Node.js test runner (`node:test`)](https://nodejs.org/api/test.html)
- [Node.js SQLite (`node:sqlite`)](https://nodejs.org/api/sqlite.html)
- [Referência Gherkin](https://cucumber.io/docs/gherkin/reference/)
- [Documentação GitHub Actions](https://docs.github.com/actions)

---

📌 *Repositório em constante evolução, acompanhando o avanço nos estudos de Qualidade de Software.*
