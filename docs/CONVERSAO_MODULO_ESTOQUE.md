# Conversão do módulo Estoque — Etapa 11

## Referência Django

A implementação foi baseada em:

- `apps/dashboard/models.py`: modelos `EstoqueConfig` e `EstoqueMovimento`.
- `apps/dashboard/forms.py`: `EstoqueMovimentoForm` e `EstoqueConfigForm`.
- `apps/dashboard/views.py`: `_estoque_saldos`, `estoque_dashboard`, `estoque_movimentos`, `estoque_movimento_create` e `estoque_config`.
- `templates/estoque/dashboard.html`.
- `templates/estoque/movimentos.html`.
- `templates/estoque/movimento_form.html`.
- `templates/estoque/config_form.html`.
- `sql/criar_estrutura_estoque.sql`.

## Funcionalidades convertidas

- Painel de saldo por produto, com pesquisa por nome, referência, fornecedor ou código.
- Exibição de até 500 produtos do tipo `P`, nulo ou vazio.
- Saldo calculado pelo histórico: `EN` e `AP` somam; `SA` e `AN` subtraem.
- Alerta de estoque baixo quando o produto está ativo e saldo é menor ou igual ao mínimo configurado.
- Exibição dos 12 lançamentos mais recentes.
- Histórico filtrável por texto e tipo, com até 500 registros apresentados.
- Registro de movimentação com produto, tipo, data, quantidade, valor unitário, documento, fornecedor e observação.
- Configuração de estoque mínimo, localização e indicador ativo.
- Bloqueio de saída/ajuste negativo acima do saldo disponível.
- Quantidade obrigatoriamente positiva e valor unitário não negativo.

## Particularidades preservadas

- O cadastro legado `PRODUTO` não recebe campos de saldo e não é alterado.
- O saldo inicial é zero. A quantidade física existente deve ser informada por lançamento de ajuste positivo, conforme orientação do Django.
- A movimentação guarda uma cópia do nome e da referência do produto no momento do lançamento.
- O Django não oferece edição nem exclusão de movimentações; por isso, a API também não expõe essas operações.
- O acesso GET à configuração é somente leitura nesta implementação. Quando ainda não há linha em `ESTOQUE_CONFIG`, os valores padrão são exibidos na tela e só são persistidos quando o usuário salva o formulário. Isso evita gravação colateral apenas por abrir a tela.
- A gravação do movimento bloqueia a linha do produto em `PRODUTO` durante a conferência de saldo para serializar lançamentos concorrentes para o mesmo produto.

## Estrutura de banco

As tabelas `ESTOQUE_CONFIG` e `ESTOQUE_MOVIMENTO` são uma extensão do TRANSPORTE WEB. O script de criação original foi copiado para `docs/sql/ESTRUTURA_ESTOQUE_POSTGRESQL.sql`.

Os modelos Django estão declarados com `managed = False`; portanto, o Django não cria essas tabelas automaticamente. A presença dos modelos no código não comprova que as tabelas já existam no PostgreSQL. O script SQL foi incluído como referência e **não foi executado** nesta etapa.

O campo `EstoqueMovimento.id` foi tipado como `BigInt` no Prisma para corresponder ao `BIGSERIAL` definido no SQL original. A API serializa esse identificador como texto para evitar erro de serialização JSON de `BigInt`.

## Rotas adicionadas

- `GET /api/estoque/dashboard?q=`
- `GET /api/estoque/movimentos?q=&tipo=`
- `GET /api/estoque/opcoes-formulario`
- `POST /api/estoque/movimentos`
- `GET /api/estoque/produto/:codigo/configuracao`
- `PUT /api/estoque/produto/:codigo/configuracao`

## Segurança operacional

Nenhuma consulta de conexão foi executada contra o PostgreSQL e nenhum registro foi inserido, alterado ou excluído. O pacote contém código e documentação. Antes de usar o módulo, validar a existência e a estrutura real das tabelas de extensão no ambiente de destino.
