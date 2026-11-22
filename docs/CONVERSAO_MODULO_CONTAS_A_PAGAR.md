# Conversão do módulo Contas a Pagar

## Fontes Django consultadas

- `apps/dashboard/models.py`: modelos `Planoconta` e `TituloPagar`.
- `apps/dashboard/forms.py`: `TituloPagarForm`.
- `apps/dashboard/views.py`: `contas_pagar_list`, `conta_pagar_create`, `conta_pagar_update` e `conta_pagar_delete`.
- `templates/contas_pagar/lista.html`.
- `templates/contas_pagar/formulario.html`.
- `templates/contas_pagar/excluir.html`.
- `config/urls.py`: rotas `financeiro/contas-a-pagar/`.

## Modelo e campos

A tabela física permanece `TITULOP`, representada pelo modelo Prisma `TituloPagar`. O credor permanece na tabela física `PLANOCONTA`, representada por `Planoconta`.

O `ID` técnico de `TITULOP` é `BIGINT`, conforme `TituloPagar` (`BigAutoField`) e o script `sql/preparar_titulop_id_postgresql.sql`; o campo correspondente no Prisma foi ajustado para `BigInt`. O `ID` de `TITULOR` também é `BIGINT` no Django e no script SQL, e seu tipo Prisma foi alinhado nesta etapa para evitar divergência no mapeamento financeiro.

Campos de `TituloPagar`:

- `id` (identificador técnico do PostgreSQL)
- `documento` (15 caracteres, opcional)
- `conta` (inteiro, opcional; preenchido pelo credor selecionado)
- `descricao` (40 caracteres, opcional; copiado do nome do credor)
- `vencimento` (data, opcional)
- `pagamento` (data, opcional)
- `valorreal` (decimal 18,2, opcional)
- `valorpago` (decimal 18,2, opcional)
- `referencia` (30 caracteres, opcional)

O `TituloPagarForm` do Django expõe somente `documento`, `vencimento`, `pagamento`, `valorreal`, `valorpago` e `referencia`. Todos são opcionais. `conta` e `descricao` não são editáveis no formulário: na criação e atualização são definidos a partir do credor vinculado.

## Regras preservadas

- Listagem ordenada por `vencimento` e `id`.
- Máximo de 500 títulos exibidos.
- Filtro por credor (`conta`).
- Pesquisa por documento, descrição do credor e referência; quando o termo é numérico, também pesquisa por conta.
- Saldo calculado como `COALESCE(VALORREAL, 0) - COALESCE(VALORPAGO, 0)`.
- Situação `aberto`: saldo maior que zero.
- Situação `quitado`: saldo menor ou igual a zero.
- Situação `vencido`: saldo maior que zero e vencimento anterior à data local atual.
- Inclusão iniciada a partir de um credor existente.
- Na edição, conta e descrição são mantidas/atualizadas com os dados do credor atualmente vinculado.
- Exclusão do título sem regra adicional de dependência no código Django consultado.

## Arquivos novos

Backend:
- `backend/src/services/contaPagar.service.js`
- `backend/src/controllers/contaPagar.controller.js`
- `backend/src/routes/contaPagar.routes.js`

Frontend:
- `frontend/src/views/financeiro/ContasPagarView.vue`
- `frontend/src/views/financeiro/ContaPagarFormView.vue`

Integração:
- API montada em `/api/contas-pagar`.
- Rotas Vue em `/financeiro/contas-a-pagar`.
- Link incluído no menu Financeiro.

## Observações de validação

- A implementação usa o modelo Prisma já presente no projeto e não cria tabelas nem executa migrations.
- Nenhum registro foi inserido, alterado ou excluído durante a geração desta etapa.
- A interface usa os campos `min="0"` e `step="0.01"` do widget original, mas a API não acrescenta uma regra de valor não-negativo que não esteja definida no `TituloPagarForm` do Django.
- A listagem aplica o filtro de situação após carregar os títulos que atendem aos filtros de credor e texto, para reproduzir a semântica de saldo com valores nulos do Django. Em bases muito grandes, poderá ser otimizada com SQL parametrizado sem alterar o comportamento.
- É necessário executar os testes integrados e validar os tipos físicos da tabela `TITULOP` no ambiente PostgreSQL antes da entrada em produção.
