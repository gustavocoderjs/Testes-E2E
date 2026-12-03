import BasePage from './BasePage';

class LoginPage extends BasePage {
  constructor() {
    super('/');
  }

  preencherEmail(email) {
    return this.preencher('input-email', email);
  }

  preencherSenha(senha) {
    return this.preencher('input-senha', senha);
  }

  entrar() {
    this.elemento('botao-entrar').click();
    return this;
  }

  login(email, senha) {
    return this.preencherEmail(email).preencherSenha(senha).entrar();
  }

  mensagem() {
    return this.elemento('mensagem-login');
  }
}

export default new LoginPage();
