const token = localStorage.getItem('token');
if (!token) window.location.href = '/';

const $ = (id) => document.getElementById(id);
const moeda = (valor) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

$('nome-usuario').textContent = localStorage.getItem('nomeUsuario') || '';

async function api(metodo, url, corpo) {
  const resposta = await fetch(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (resposta.status === 401) {
    localStorage.clear();
    window.location.href = '/';
    throw new Error('Sessão expirada');
  }
  const dados = resposta.status === 204 ? null : await resposta.json();
  return { ok: resposta.ok, status: resposta.status, dados };
}

function mostrarMensagem(elemento, texto, tipo) {
  elemento.className = `mensagem ${tipo}`;
  elemento.textContent = texto;
  elemento.hidden = false;
}

function textoErro(dados) {
  return dados?.erros ? dados.erros.join('. ') : dados?.erro || 'Erro inesperado';
}

// ---------- lista ----------
async function carregarProdutos() {
  $('carregando').hidden = false;
  $('erro-lista').hidden = true;
  $('lista-vazia').hidden = true;
  $('corpo-tabela').innerHTML = '';

  try {
    const busca = encodeURIComponent($('busca').value.trim());
    const { ok, dados } = await api('GET', `/api/produtos?busca=${busca}`);
    if (!ok) throw new Error();
    renderizarTabela(dados);
    preencherSelect(dados);
  } catch (erro) {
    if (erro.message !== 'Sessão expirada') {
      mostrarMensagem($('erro-lista'), 'Não foi possível carregar os produtos. Tente novamente.', 'erro');
    }
  } finally {
    $('carregando').hidden = true;
  }
}

function renderizarTabela(lista) {
  $('lista-vazia').hidden = lista.length > 0;
  for (const produto of lista) {
    const linha = document.createElement('tr');
    linha.dataset.cy = 'linha-produto';
    linha.dataset.sku = produto.sku;
    linha.innerHTML = `
      <td data-cy="celula-nome"></td>
      <td data-cy="celula-sku"></td>
      <td data-cy="celula-preco">${moeda(produto.preco)}</td>
      <td data-cy="celula-estoque">${produto.estoque}</td>
      <td><button type="button" class="perigo" data-cy="botao-excluir">Excluir</button></td>`;
    // textContent evita injeção de HTML (XSS) a partir do nome do produto
    linha.querySelector('[data-cy="celula-nome"]').textContent = produto.nome;
    linha.querySelector('[data-cy="celula-sku"]').textContent = produto.sku;
    linha.querySelector('button').setAttribute('aria-label', `Excluir ${produto.nome}`);
    linha.querySelector('button').addEventListener('click', () => excluirProduto(produto));
    $('corpo-tabela').appendChild(linha);
  }
}

function preencherSelect(lista) {
  const selecionado = $('produto-pedido').value; // mantém a escolha do usuário ao recarregar
  $('produto-pedido').innerHTML = lista
    .map((p) => `<option value="${p.id}">${p.sku} - estoque ${p.estoque}</option>`)
    .join('');
  if (lista.some((p) => String(p.id) === selecionado)) $('produto-pedido').value = selecionado;
}

async function excluirProduto(produto) {
  if (!window.confirm(`Excluir o produto ${produto.nome}?`)) return;
  const { ok, dados } = await api('DELETE', `/api/produtos/${produto.id}`);
  if (!ok) return mostrarMensagem($('mensagem-produto'), textoErro(dados), 'erro');
  mostrarMensagem($('mensagem-produto'), 'Produto excluído com sucesso', 'sucesso');
  carregarProdutos();
}

// ---------- cadastro ----------
$('form-produto').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const form = evento.target;
  const corpo = {
    nome: form.nome.value,
    sku: form.sku.value,
    preco: form.preco.value === '' ? null : Number(form.preco.value),
    estoque: form.estoque.value === '' ? null : Number(form.estoque.value),
  };
  const { ok, dados } = await api('POST', '/api/produtos', corpo);
  if (!ok) return mostrarMensagem($('mensagem-produto'), textoErro(dados), 'erro');
  mostrarMensagem($('mensagem-produto'), `Produto ${dados.sku} cadastrado com sucesso`, 'sucesso');
  form.reset();
  carregarProdutos();
});

// ---------- busca (com debounce) ----------
let temporizador;
$('busca').addEventListener('input', () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(carregarProdutos, 300);
});

// ---------- pedido ----------
$('form-pedido').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  $('resumo-pedido').hidden = true;
  const itens = [{ produtoId: Number($('produto-pedido').value), quantidade: Number($('quantidade').value) }];
  const { ok, dados } = await api('POST', '/api/pedidos', { itens });
  if (!ok) return mostrarMensagem($('mensagem-pedido'), textoErro(dados), 'erro');

  mostrarMensagem($('mensagem-pedido'), 'Pedido realizado com sucesso', 'sucesso');
  $('pedido-id').textContent = `#${dados.id}`;
  $('pedido-subtotal').textContent = moeda(dados.subtotal);
  $('pedido-desconto').textContent = `${moeda(dados.desconto)} (${dados.percentualDesconto}%)`;
  $('pedido-total').textContent = moeda(dados.total);
  $('resumo-pedido').hidden = false;
  carregarProdutos();
});

// ---------- logout ----------
$('botao-sair').addEventListener('click', async () => {
  await api('POST', '/api/logout').catch(() => {});
  localStorage.clear();
  window.location.href = '/';
});

carregarProdutos();
