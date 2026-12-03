const form = document.getElementById('form-login');
const mensagem = document.getElementById('mensagem-login');

function mostrarErro(texto) {
  mensagem.textContent = texto;
  mensagem.hidden = false;
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mensagem.hidden = true;

  const email = form.email.value.trim();
  const senha = form.senha.value;
  if (!email || !senha) return mostrarErro('Preencha e-mail e senha');

  try {
    const resposta = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, senha }),
    });
    const corpo = await resposta.json();
    if (!resposta.ok) return mostrarErro(corpo.erro);

    localStorage.setItem('token', corpo.token);
    localStorage.setItem('nomeUsuario', corpo.nome);
    window.location.href = '/produtos';
  } catch {
    mostrarErro('Não foi possível conectar ao servidor');
  }
});
