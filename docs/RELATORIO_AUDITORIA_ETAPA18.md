# Relatório de auditoria e consolidação — Etapa 18

## Escopo

Revisão estática do pacote `TRANSPORTE_JS_MIGRACAO_ETAPA17`, confrontando a estrutura JavaScript/Prisma com o projeto Django original fornecido em `TRANSPORTE(1).zip`. Não foi feita conexão com PostgreSQL nem qualquer operação de escrita.

## Resultados verificáveis

- 16 classes de modelo no `apps/dashboard/models.py` original.
- 16 modelos no `backend/prisma/schema.prisma`.
- Conferência estática das colunas físicas declaradas por `db_column` e `@map`: os 16 modelos estão representados; a relação `Viagem.cliente` usa `VIAGEM.CODIGO` como referência a `CLIENTE.CODIGO`, conforme o ForeignKey Django com `db_constraint=False`.
- 36 arquivos `.vue` encontrados.
- 52 arquivos `.js` encontrados em `backend/src` e 3 em `frontend/src` (55 no total).
- 36 blocos `<script>` Vue verificados com `node --check`.
- Sintaxe dos 55 arquivos JavaScript verificada com `node --check`.
- Imports relativos declarados no router e app, e imports locais dos módulos, verificados estaticamente.
- 86 handlers chamados pelas rotas Express conferidos com as exportações dos controllers.
- Todos os 16 delegates Prisma utilizados pelos serviços correspondem a modelos declarados no schema; nenhum delegate desconhecido ou modelo não utilizado foi encontrado na busca estática.
- O ZIP da Etapa 17 abriu sem erro no teste de integridade.

## Limitações do ambiente

A instalação de dependências do backend foi tentada, mas excedeu o tempo limite do ambiente. Por isso, não foi possível executar `prisma validate`, `prisma generate`, o build do Vite nem testes HTTP integrados. A auditoria estática não deve ser interpretada como compilação ou homologação funcional.

## Bloqueador de segurança: autenticação

O arquivo Django original `apps/dashboard/views.py` contém 64 ocorrências de `@login_required`. A aplicação Node/Vue atual não possui fluxo de login, sessão/token nem middleware de autenticação/autorização. Portanto, a proteção de acesso do Django ainda não foi portada. **O projeto não está pronto para produção nem deve ser exposto em rede/internet até implementar e testar autenticação e autorização.**

## Banco de dados

- Não foi usado backup de dados e nenhum registro foi inserido, atualizado ou excluído.
- O Prisma está configurado para PostgreSQL e usa `@map`/`@@map` para preservar nomes físicos.
- A confirmação final de tipos, nulabilidade, PKs, índices, constraints e sequências depende do PostgreSQL real. O relatório original do Django já aponta chaves técnicas adicionadas em algumas tabelas e a necessidade de validar a estrutura.
- Não executar `prisma migrate`, `prisma db push` ou scripts SQL de extensão contra a base original sem backup e plano específico.

## Próximas ações recomendadas

1. Instalar dependências em ambiente com acesso ao npm.
2. Executar `npm run check:syntax`.
3. Executar `npm run prisma:validate` e `npm run prisma:generate`.
4. Executar `npm run build:frontend`.
5. Implementar autenticação e autorização equivalentes ao acesso protegido no Django.
6. Comparar o schema Prisma com o PostgreSQL real e homologar em cópia restaurada.
7. Executar testes CRUD, regras de negócio, concorrência, relatórios, impressão e exportação.
8. Somente após aprovação, planejar implantação.

## Conclusão

A consolidação estática encontrou a estrutura dos 16 modelos representada no Prisma e não encontrou erros de sintaxe JavaScript ou imports locais ausentes na verificação realizada. Entretanto, sem validação Prisma, build Vite, testes integrados e autenticação, esta entrega é uma **versão de desenvolvimento auditada estaticamente**, não uma versão pronta para produção.
