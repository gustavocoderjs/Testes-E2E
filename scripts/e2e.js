/**
 * Sobe a aplicação em modo de teste, espera o /health responder,
 * roda a suíte do Cypress e encerra o servidor no final.
 *
 * Substitui o pacote start-server-and-test, que depende do wmic.exe
 * (removido das versões recentes do Windows 11).
 *
 * Uso: npm run test:e2e            (todos os testes)
 *      npm run test:e2e -- --spec "cypress/e2e/api/**"
 */
const { spawn } = require('node:child_process');
const path = require('node:path');
const cypress = require('cypress');

const RAIZ = path.join(__dirname, '..');
const URL_SAUDE = 'http://localhost:3000/health';

const servidor = spawn(process.execPath, ['--no-warnings', 'src/server.js', '--test'], {
  cwd: RAIZ,
  stdio: 'inherit',
});

async function aguardarServidor(tentativas = 50) {
  for (let i = 0; i < tentativas; i++) {
    try {
      const resposta = await fetch(URL_SAUDE);
      if (resposta.ok) return;
    } catch {
      // servidor ainda subindo
    }
    await new Promise((resolver) => setTimeout(resolver, 200));
  }
  throw new Error(`A aplicação não respondeu em ${URL_SAUDE}`);
}

function encerrar(codigo) {
  servidor.kill();
  process.exit(codigo);
}

async function principal() {
  await aguardarServidor();

  const indiceSpec = process.argv.indexOf('--spec');
  const opcoes = indiceSpec > -1 ? { spec: process.argv[indiceSpec + 1] } : {};

  const resultado = await cypress.run(opcoes);
  if (resultado.status === 'failed') {
    console.error(resultado.message);
    return encerrar(1);
  }
  encerrar(resultado.totalFailed > 0 ? 1 : 0);
}

principal().catch((erro) => {
  console.error(erro.message);
  encerrar(1);
});
