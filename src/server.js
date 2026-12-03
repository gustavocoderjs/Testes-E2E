/**
 * Mini ERP - aplicação alvo dos testes.
 * Servidor HTTP sem frameworks (apenas módulos nativos do Node).
 *
 *   npm start            -> modo normal   (data/app.db)
 *   npm run start:test   -> modo de teste (data/app-test.db + rota /api/test/reset)
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { abrirBanco, popularBanco, bancoVazio, senhaConfere } = require('./db');
const { validarProduto } = require('./regras/produto');
const { ErroRegraNegocio } = require('./regras/pedido');
const ProdutoRepository = require('./repositorios/ProdutoRepository');
const PedidoRepository = require('./repositorios/PedidoRepository');

const MODO_TESTE = process.argv.includes('--test');
const PORTA = Number(process.env.PORT) || 3000;
const ARQUIVO_BANCO = path.join(__dirname, '..', 'data', MODO_TESTE ? 'app-test.db' : 'app.db');
const PASTA_PUBLICA = path.join(__dirname, '..', 'public');

const db = abrirBanco(ARQUIVO_BANCO);
if (MODO_TESTE || bancoVazio(db)) popularBanco(db);

const produtos = new ProdutoRepository(db);
const pedidos = new PedidoRepository(db, produtos);
const sessoes = new Map(); // token -> { id, nome, email }

// ---------- utilitários HTTP ----------
function responder(res, status, corpo) {
  if (corpo === undefined) {
    res.writeHead(status);
    return res.end();
  }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(corpo));
}

function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    let dados = '';
    req.on('data', (parte) => (dados += parte));
    req.on('end', () => {
      if (!dados) return resolve({});
      try {
        resolve(JSON.parse(dados));
      } catch {
        reject(new ErroRegraNegocio('JSON inválido'));
      }
    });
  });
}

function usuarioAutenticado(req) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  return tipo === 'Bearer' ? sessoes.get(token) : undefined;
}

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

function servirArquivo(res, caminhoUrl) {
  const nome = caminhoUrl === '/' ? 'index.html' : caminhoUrl === '/produtos' ? 'produtos.html' : caminhoUrl.slice(1);
  const arquivo = path.normalize(path.join(PASTA_PUBLICA, nome));
  if (!arquivo.startsWith(PASTA_PUBLICA) || !fs.existsSync(arquivo) || fs.statSync(arquivo).isDirectory()) {
    return responder(res, 404, { erro: 'Recurso não encontrado' });
  }
  res.writeHead(200, { 'Content-Type': `${TIPOS[path.extname(arquivo)] || 'text/plain'}; charset=utf-8` });
  fs.createReadStream(arquivo).pipe(res);
}

function normalizarProduto(corpo) {
  return {
    nome: corpo.nome,
    sku: typeof corpo.sku === 'string' ? corpo.sku.trim().toUpperCase() : corpo.sku,
    preco: corpo.preco,
    estoque: corpo.estoque,
  };
}

// ---------- rotas ----------
async function rotear(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;
  const metodo = req.method;

  if (pathname === '/health') return responder(res, 200, { status: 'ok', modoTeste: MODO_TESTE });

  if (!pathname.startsWith('/api/')) return servirArquivo(res, pathname);

  // Rota exclusiva do modo de teste: restaura a massa de dados.
  if (MODO_TESTE && metodo === 'POST' && pathname === '/api/test/reset') {
    popularBanco(db);
    sessoes.clear();
    return responder(res, 204);
  }

  if (metodo === 'POST' && pathname === '/api/login') {
    const { email, senha } = await lerCorpo(req);
    if (!email || !senha) return responder(res, 400, { erro: 'E-mail e senha são obrigatórios' });
    const usuario = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(String(email).trim().toLowerCase());
    if (!usuario || !senhaConfere(String(senha), usuario.senha_hash)) {
      return responder(res, 401, { erro: 'E-mail ou senha inválidos' });
    }
    const token = crypto.randomUUID();
    sessoes.set(token, { id: usuario.id, nome: usuario.nome, email: usuario.email });
    return responder(res, 200, { token, nome: usuario.nome });
  }

  // Daqui para baixo, todas as rotas exigem autenticação.
  if (!usuarioAutenticado(req)) return responder(res, 401, { erro: 'Não autenticado' });

  if (metodo === 'POST' && pathname === '/api/logout') {
    sessoes.delete(req.headers.authorization.split(' ')[1]);
    return responder(res, 204);
  }

  if (pathname === '/api/produtos') {
    if (metodo === 'GET') return responder(res, 200, produtos.listar(url.searchParams.get('busca') || ''));
    if (metodo === 'POST') {
      const dados = normalizarProduto(await lerCorpo(req));
      const erros = validarProduto(dados);
      if (erros.length) return responder(res, 400, { erros });
      if (produtos.skuEmUso(dados.sku)) return responder(res, 409, { erro: `SKU ${dados.sku} já cadastrado` });
      return responder(res, 201, produtos.criar(dados));
    }
  }

  const rotaProduto = pathname.match(/^\/api\/produtos\/(\d+)$/);
  if (rotaProduto) {
    const id = Number(rotaProduto[1]);
    const existente = produtos.buscarPorId(id);
    if (!existente) return responder(res, 404, { erro: 'Produto não encontrado' });

    if (metodo === 'GET') return responder(res, 200, existente);
    if (metodo === 'PUT') {
      const dados = normalizarProduto(await lerCorpo(req));
      const erros = validarProduto(dados);
      if (erros.length) return responder(res, 400, { erros });
      if (produtos.skuEmUso(dados.sku, id)) return responder(res, 409, { erro: `SKU ${dados.sku} já cadastrado` });
      return responder(res, 200, produtos.atualizar(id, dados));
    }
    if (metodo === 'DELETE') {
      if (produtos.possuiPedidos(id)) {
        return responder(res, 409, { erro: 'Produto possui pedidos e não pode ser excluído' });
      }
      produtos.remover(id);
      return responder(res, 204);
    }
  }

  if (metodo === 'POST' && pathname === '/api/pedidos') {
    const { itens } = await lerCorpo(req);
    return responder(res, 201, pedidos.criar(itens));
  }

  const rotaPedido = pathname.match(/^\/api\/pedidos\/(\d+)$/);
  if (metodo === 'GET' && rotaPedido) {
    const pedido = pedidos.buscarPorId(Number(rotaPedido[1]));
    return pedido ? responder(res, 200, pedido) : responder(res, 404, { erro: 'Pedido não encontrado' });
  }

  return responder(res, 404, { erro: 'Rota não encontrada' });
}

const servidor = http.createServer(async (req, res) => {
  try {
    await rotear(req, res);
  } catch (erro) {
    if (erro instanceof ErroRegraNegocio) return responder(res, erro.status, { erro: erro.message });
    console.error(erro);
    responder(res, 500, { erro: 'Erro interno' });
  }
});

servidor.listen(PORTA, () => {
  console.log(`Mini ERP rodando em http://localhost:${PORTA}${MODO_TESTE ? ' (modo de teste)' : ''}`);
});
