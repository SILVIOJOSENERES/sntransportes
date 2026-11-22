# TRANSPORTE WEB — Migração Django para Vue, Node e Prisma

Projeto de migração do sistema Django/Python para JavaScript, Vue 3, Node.js/Express, Prisma ORM e PostgreSQL.

## Estrutura

- `frontend/`: interface Vue 3, Vue Router, Pinia e Vite.
- `backend/`: API REST Node.js/Express.
- `backend/prisma/schema.prisma`: mapeamento dos 16 modelos Django para as tabelas legadas.
- `docs/`: inventário, notas de conversão e auditoria.
- `scripts/auditoria-estatica.mjs`: verificações de sintaxe e referências locais sem precisar conectar ao banco.

## Requisitos

- Ubuntu 22.04 ou superior (ou distribuição Linux equivalente).
- Node.js 20 ou superior e npm.
- PostgreSQL com o banco legado já existente.
- Acesso de leitura/escrita ao banco somente quando iniciar a homologação funcional.

## Instalação das dependências

Na raiz do projeto:

```bash
npm run install:all
```

## Configuração do backend

```bash
cp backend/.env.example backend/.env
nano backend/.env
```

Configure `DATABASE_URL` com os dados locais do PostgreSQL. Não compartilhe esse arquivo e não coloque credenciais no Git.

O padrão `HOST=127.0.0.1` mantém a API acessível somente localmente. Não altere para `0.0.0.0` enquanto a autenticação e as proteções de acesso não estiverem implementadas e testadas.

## Configuração do frontend

```bash
cp frontend/.env.example frontend/.env
```

Ajuste `VITE_API_URL` se a API estiver em outro endereço.

## Verificação estática

```bash
npm run check:syntax
```

Esse comando verifica sintaxe dos arquivos JavaScript, blocos `<script>` dos componentes Vue, imports relativos e handlers declarados nas rotas Express. Ele não substitui o build do Vite, a validação do Prisma nem testes HTTP/SQL.

## Validar e gerar o Prisma Client

Depois de instalar as dependências e configurar `backend/.env`:

```bash
npm run prisma:validate
npm run prisma:generate
```

O `schema.prisma` foi elaborado a partir de `apps/dashboard/models.py` e mantém os nomes físicos com `@map`/`@@map`. Antes de usar em homologação, compare-o com o esquema real do PostgreSQL. Se for necessário introspectar com `prisma db pull`, faça uma cópia do `schema.prisma` primeiro, pois o comando pode reescrever o arquivo local.

## Executar em desenvolvimento

Abra dois terminais na raiz do projeto.

Terminal 1:

```bash
npm run dev:backend
```

Terminal 2:

```bash
npm run dev:frontend
```

A interface Vite fica normalmente em `http://localhost:5173` e a API em `http://localhost:3000`.

## Build do frontend

```bash
npm run build:frontend
```

## Proteção do banco legado — leia antes de executar

**Não execute `prisma migrate dev`, `prisma migrate deploy` ou `prisma db push` contra o banco legado nesta fase.** Os modelos Django usam `managed = False` e o objetivo é mapear as tabelas existentes, não recriá-las.

Não execute automaticamente scripts SQL incluídos na documentação. Alguns adicionam identificadores técnicos ou tabelas auxiliares e exigem backup, conferência de constraints, sequências e validação do esquema real.

A etapa de consolidação não exige importação de registros nem executa comandos de gravação no PostgreSQL. A primeira homologação deve usar uma cópia restaurada do banco, nunca a única base original.

## Autenticação da Etapa 19

A API agora autentica com os usuários já existentes na tabela padrão `auth_user` do Django, verificando hashes `pbkdf2_sha256` sem modificar usuários ou senhas. Todas as rotas funcionais exigem cookie de sessão válido. Consulte `docs/ETAPA19_AUTENTICACAO_SEGURANCA.md`.

Configure a chave JWT antes de iniciar o backend:

```bash
openssl rand -hex 32
```

Copie o resultado para `AUTH_JWT_SECRET` em `backend/.env`. A API falha ao iniciar se a chave estiver ausente ou tiver menos de 32 bytes.

Teste o verificador de hash:

```bash
npm --prefix backend test
```

## Pendências antes de produção

1. Homologar o login HTTP usando uma cópia do PostgreSQL com a tabela `auth_user` e contas ativas reais.
2. Confirmar que todos os usuários usam hashes `pbkdf2_sha256`; outros algoritmos exigem verificador adicional ou redefinição administrativa de senha.
3. Validar o schema Prisma com a versão instalada do CLI e comparar colunas, tipos e chaves com o PostgreSQL real.
4. Executar o build Vite e corrigir eventuais erros de compilação.
5. Testar endpoints e regras de negócio com uma cópia de homologação.
6. Conferir constraints, índices, sequências e tabelas auxiliares do estoque, boletos, empresa e títulos.
7. Avaliar permissões por grupo/perfil, recuperação de senha, auditoria e política de backup antes da produção.
8. Publicar frontend e API sob a mesma origem de site com HTTPS e proxy reverso, ou implementar configuração adicional de cookies/CSRF para sites separados.

Consulte `docs/RELATORIO_AUDITORIA_ETAPA18.md` e `docs/ETAPA19_AUTENTICACAO_SEGURANCA.md` para os resultados e limites conhecidos.
