# Etapa 19 — Autenticação e segurança

## Base de compatibilidade Django

O `config/settings.py` do projeto fornecido instala `django.contrib.auth` e não declara `AUTH_USER_MODEL`. O projeto utiliza, portanto, o modelo de usuário padrão do Django, cuja tabela padrão é `auth_user`. O template `templates/registration/login.html` solicita `username` e `password`, e as URLs originais utilizam `LoginView` e `LogoutView`. As views funcionais são protegidas por `@login_required`.

A nova API consulta `auth_user` somente para autenticar e conferir se a conta continua ativa. O hash de senha padrão `pbkdf2_sha256` é verificado no Node.js usando PBKDF2-SHA256, sem ler nem alterar senhas em texto claro e sem redefinir hashes.

**Limite conhecido:** o verificador implementa o hasheador `pbkdf2_sha256`, que é o padrão do Django indicado pelas configurações fornecidas. Se o banco tiver hashes de outro algoritmo (por exemplo, Argon2 ou bcrypt), essas contas não autenticarão por esta implementação; será necessário adicionar o verificador correspondente ou redefinir a senha pelo procedimento administrativo do Django. Não há fallback para senha em texto claro.

## Endpoints

- `POST /api/auth/login`: valida usuário e senha e cria cookie de sessão.
- `GET /api/auth/me`: retorna os dados básicos do usuário autenticado.
- `POST /api/auth/logout`: remove o cookie de sessão.
- `GET /api/health`: verificação pública de disponibilidade da API.

Todas as demais rotas `/api` passam pelo middleware `requireAuth`.

## Proteções incluídas

- Cookie `HttpOnly`, `SameSite=Lax` e `Secure` em produção.
- Token JWT HS256 com validade de 8 horas, emissor e audiência definidos.
- Chave JWT obrigatória com pelo menos 32 bytes.
- Verificação de `is_active` em `auth_user` a cada requisição protegida, permitindo bloquear imediatamente contas desativadas.
- Limite de 8 tentativas de login por IP em 15 minutos.
- CORS com credenciais e origem explícita.
- Conferência de `Origin` nas operações POST, PUT, PATCH e DELETE quando o cabeçalho estiver presente.
- Erros de login genéricos para não revelar se o usuário existe.
- Nenhuma rota de criação, alteração ou redefinição de usuário foi criada.

## Configuração no Ubuntu

Na raiz do projeto:

```bash
cp backend/.env.example backend/.env
openssl rand -hex 32
```

Copie o resultado para `AUTH_JWT_SECRET` no `backend/.env`. Configure também `DATABASE_URL` e mantenha `FRONTEND_ORIGIN=http://localhost:5173` no desenvolvimento local. Não use a chave de exemplo em ambiente real.

Instale as dependências:

```bash
npm run install:all
```

Execute testes unitários do verificador de hash:

```bash
npm --prefix backend test
```

Depois, inicie o backend e o frontend em terminais separados:

```bash
npm run dev:backend
npm run dev:frontend
```

A tela inicial encaminhará para `/login`. Use as credenciais existentes no Django.

## Observações de implantação

- A tabela `auth_user` precisa existir no banco conectado e conter os campos padrão do Django.
- A autenticação lê a tabela existente; não cria nem altera usuários.
- A conta precisa estar com `is_active = true`.
- O frontend e a API devem ser publicados na mesma origem de site, preferencialmente com proxy reverso, para manter o cookie `SameSite=Lax`. Se forem hospedados em sites diferentes, será necessária configuração adicional de cookie, CORS e proteção CSRF.
- Em produção, use HTTPS, `NODE_ENV=production`, chave secreta forte e `FRONTEND_ORIGIN` exata.
- A implementação reproduz o requisito de login das views Django. Não implementa ainda permissões por grupo, permissões específicas do Django Admin, recuperação de senha ou gestão de usuários.
- Não execute `prisma migrate`, `prisma db push` ou scripts SQL no banco original para habilitar esta etapa.

## Testes e limites desta etapa

Os testes unitários verificam a compatibilidade do algoritmo PBKDF2-SHA256 e a rejeição de senha incorreta/hash não suportado. A autenticação HTTP completa precisa ser homologada em uma cópia do banco PostgreSQL que contenha a tabela `auth_user`. Não foram criados, alterados ou excluídos registros.
