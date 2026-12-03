# language: pt
Funcionalidade: Login
  Como administrador do Mini ERP
  Quero acessar o sistema com e-mail e senha
  Para gerenciar produtos e pedidos com segurança

  Contexto:
    Dado que estou na tela de login

  Cenário: Login com credenciais válidas
    Quando informo o e-mail "admin@minierp.com" e a senha "Senha@123"
    E clico em "Entrar"
    Então sou direcionado para a tela de produtos
    E vejo a saudação "Olá, Admin QA"

  Cenário: Login com senha incorreta
    Quando informo o e-mail "admin@minierp.com" e a senha "senha-errada"
    E clico em "Entrar"
    Então vejo a mensagem "E-mail ou senha inválidos"
    E continuo na tela de login

  Cenário: Campos obrigatórios
    Quando clico em "Entrar" sem preencher os campos
    Então vejo a mensagem "Preencha e-mail e senha"
    E nenhuma requisição de login é enviada

  Cenário: Acesso direto sem autenticação
    Dado que não estou autenticado
    Quando acesso a página "/produtos"
    Então sou redirecionado para a tela de login
