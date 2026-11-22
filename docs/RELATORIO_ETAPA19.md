# Relatório — Etapa 19

## Resultado

Implementada a autenticação da API Node.js com reutilização dos usuários padrão do Django.

## Origem das decisões

A decisão de consultar `auth_user` está fundamentada em `config/settings.py` (aplicativos `django.contrib.auth`, sem `AUTH_USER_MODEL` personalizado), `config/urls.py` (LoginView/LogoutView) e `templates/registration/login.html` (campos username/password). As views Django incluem `@login_required`.

## Itens entregues

- Tela Vue de login.
- Store Pinia para estado de autenticação.
- Guard do Vue Router.
- API de login, usuário atual e logout.
- Verificação de hash PBKDF2-SHA256 compatível com Django.
- Cookie HttpOnly, SameSite=Lax e Secure em produção.
- JWT de 8 horas.
- Verificação de conta ativa em cada requisição protegida.
- Limite de tentativas de login.
- Proteção de origem para métodos de alteração.
- Testes unitários locais do verificador de hash.

## Não realizado

- Nenhuma consulta ou gravação foi feita no PostgreSQL real.
- Nenhum usuário foi criado, alterado ou excluído.
- Não houve build Vite nem teste HTTP integrado, pois dependências externas não foram instaladas nesta execução.
- Não foram implementadas permissões granulares por grupo, administração de usuários ou recuperação de senha.

## Critério de homologação

Usar uma cópia do banco original, verificar a presença de `auth_user`, confirmar hash PBKDF2-SHA256 e testar login, logout, sessão expirada, usuário inativo e tentativa de acesso anônimo a cada grupo de endpoints.
