// Testes de API: CRUD de produtos e regras de validação
describe('API | Produtos', () => {
  beforeEach(() => {
    cy.autenticarApi();
  });

  it('[CT-API-10] lista os produtos da massa inicial, ordenados por nome e com o contrato esperado', () => {
    cy.api({ url: '/api/produtos' }).then(({ status, body }) => {
      expect(status).to.eq(200);
      expect(body).to.have.length(3);
      expect(body.map((p) => p.nome)).to.deep.eq(['Monitor 24 pol', 'Mouse sem fio', 'Teclado Mecânico']);
      body.forEach((produto) => {
        expect(produto).to.have.all.keys('id', 'nome', 'sku', 'preco', 'estoque');
        expect(produto.preco).to.be.a('number');
        expect(produto.estoque).to.be.a('number');
      });
    });
  });

  it('[CT-API-11] busca por parte do nome ou do SKU, sem diferenciar maiúsculas', () => {
    cy.api({ url: '/api/produtos?busca=MOUSE' }).its('body').should('have.length', 1);
    cy.api({ url: '/api/produtos?busca=mon-0' }).its('body.0.sku').should('eq', 'MON-001');
    cy.api({ url: '/api/produtos?busca=inexistente' }).its('body').should('have.length', 0);
  });

  it('[CT-API-12] cria produto (201), normaliza o SKU e permite consultá-lo pelo id', () => {
    cy.fixture('produtos').then(({ novo }) => {
      cy.api({ method: 'POST', url: '/api/produtos', body: { ...novo, sku: ' hed-001 ' } }).then(({ status, body }) => {
        expect(status).to.eq(201);
        expect(body).to.include({ nome: novo.nome, sku: 'HED-001', preco: novo.preco, estoque: novo.estoque });
        cy.api({ url: `/api/produtos/${body.id}` }).its('body.sku').should('eq', 'HED-001');
      });
    });
  });

  it('[CT-API-13] não permite SKU duplicado (409)', () => {
    cy.api({ method: 'POST', url: '/api/produtos', body: { nome: 'Outro teclado', sku: 'TEC-001', preco: 100, estoque: 1 } })
      .then(({ status, body }) => {
        expect(status).to.eq(409);
        expect(body.erro).to.eq('SKU TEC-001 já cadastrado');
      });
  });

  // Particionamento de equivalência + valor limite, em formato de tabela
  const invalidos = [
    { caso: 'nome com 2 caracteres', dados: { nome: 'ab' }, erro: 'Nome deve ter entre 3 e 100 caracteres' },
    { caso: 'SKU fora do padrão', dados: { sku: 'HED1' }, erro: 'SKU deve seguir o formato AAA-000' },
    { caso: 'preço zero', dados: { preco: 0 }, erro: 'Preço deve ser maior que zero' },
    { caso: 'preço como texto', dados: { preco: '10' }, erro: 'Preço deve ser um número' },
    { caso: 'preço com 3 casas', dados: { preco: 10.999 }, erro: 'Preço deve ter no máximo 2 casas decimais' },
    { caso: 'estoque negativo', dados: { estoque: -1 }, erro: 'Estoque não pode ser negativo' },
    { caso: 'estoque decimal', dados: { estoque: 1.5 }, erro: 'Estoque deve ser um número inteiro' },
  ];
  invalidos.forEach(({ caso, dados, erro }) => {
    it(`[CT-API-14] rejeita ${caso} com 400`, () => {
      cy.fixture('produtos').then(({ novo }) => {
        cy.api({ method: 'POST', url: '/api/produtos', body: { ...novo, ...dados } }).then((resposta) => {
          expect(resposta.status).to.eq(400);
          expect(resposta.body.erros).to.include(erro);
        });
      });
    });
  });

  it('[CT-API-15] JSON malformado retorna 400 e não derruba o servidor', () => {
    cy.request({
      method: 'POST',
      url: '/api/produtos',
      body: '{"nome": "quebrado"',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Cypress.env('token')}` },
      failOnStatusCode: false,
    }).its('status').should('eq', 400);
    cy.request('/health').its('body.status').should('eq', 'ok');
  });

  it('[CT-API-16] atualiza produto (200) e retorna 404 para id inexistente', () => {
    cy.api({ method: 'PUT', url: '/api/produtos/2', body: { nome: 'Mouse Pro', sku: 'MOU-001', preco: 120.5, estoque: 30 } })
      .then(({ status, body }) => {
        expect(status).to.eq(200);
        expect(body).to.include({ nome: 'Mouse Pro', preco: 120.5, estoque: 30 });
      });
    cy.api({ method: 'PUT', url: '/api/produtos/9999', body: {} }).its('status').should('eq', 404);
  });

  it('[CT-API-17] atualizar usando o SKU de outro produto retorna 409', () => {
    cy.api({ method: 'PUT', url: '/api/produtos/2', body: { nome: 'Mouse', sku: 'TEC-001', preco: 10, estoque: 1 } })
      .its('status')
      .should('eq', 409);
  });

  it('[CT-API-18] exclui produto sem pedidos (204) e depois ele não existe mais (404)', () => {
    cy.api({ method: 'DELETE', url: '/api/produtos/2' }).its('status').should('eq', 204);
    cy.api({ url: '/api/produtos/2' }).its('status').should('eq', 404);
  });

  it('[CT-API-19] não exclui produto que já tem pedido (409)', () => {
    cy.api({ method: 'POST', url: '/api/pedidos', body: { itens: [{ produtoId: 1, quantidade: 1 }] } });
    cy.api({ method: 'DELETE', url: '/api/produtos/1' }).then(({ status, body }) => {
      expect(status).to.eq(409);
      expect(body.erro).to.eq('Produto possui pedidos e não pode ser excluído');
    });
  });
});
