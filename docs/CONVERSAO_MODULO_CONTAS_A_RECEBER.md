# Conversão do módulo Contas a Receber

## Fonte Django utilizada

- `apps/dashboard/models.py`: modelo `TituloReceber`, tabela física `TITULOR`.
- `apps/dashboard/forms.py`: `TituloReceberForm`.
- `apps/dashboard/views.py`: `receber_list`, `receber_create`, `receber_update` e `receber_delete`.
- `templates/financeiro/receber_lista.html`.
- `templates/financeiro/receber_form.html`.
- `templates/financeiro/receber_excluir.html`.

## Regras preservadas

- A tabela `TITULOR` é compartilhada por títulos do tipo `A` (Aluno) e `C` (Cliente / viagem).
- Campos do formulário: `tipo`, `aluno`, `nome`, `ano`, `mes`, `vencimento`, `pagamento`, `valor_real`, `valor_pago`, `doc` e campo auxiliar `viagem`.
- `tipo`, `aluno`, `nome`, `vencimento` e `valor_real` são obrigatórios no formulário Django.
- `nome` tem limite de 40 caracteres; `doc`, 30.
- Valores não podem ser negativos e `valor_pago` não pode superar `valor_real`.
- A viagem só pode ser vinculada a título do tipo `C`.
- Ao selecionar viagem, o sistema grava `CODIGOVIAGEM`, substitui `ALUNO` pelo código do cliente da viagem e `NOME` pelo nome do cliente (limitado a 40 caracteres).
- Ao criar título sem viagem, `CODIGOVIAGEM` fica nulo.
- Na edição, se o campo de viagem for deixado vazio, o Django mantém o `codigo_viagem` já existente; o backend reproduz esse comportamento.
- `ANO` e `MES` são derivados da data de vencimento.
- Saldo = `VALORREAL - VALORPAGO`.
- Situação `aberto`: saldo > 0; `quitado`: saldo <= 0; `vencido`: saldo > 0 e vencimento anterior à data local (`America/Recife`).
- Pesquisa por nome/documento e, quando o termo é numérico, por aluno, viagem e ID.
- Filtros por tipo e situação; ordenação por vencimento e ID; máximo de 500 itens exibidos.
- O código do aluno/cliente é um inteiro simples no formulário Django, não um ModelChoiceField. A interface mantém o campo numérico e oferece sugestões dos cadastros existentes sem impedir códigos legados.

## Implementação JavaScript

### Backend

- `backend/src/services/contaReceber.service.js`
- `backend/src/controllers/contaReceber.controller.js`
- `backend/src/routes/contaReceber.routes.js`
- Rota montada em `/api/contas-receber`.

### Frontend

- `frontend/src/views/financeiro/ContasReceberView.vue`
- `frontend/src/views/financeiro/ContaReceberFormView.vue`
- Rotas Vue em `/financeiro/contas-a-receber`.
- Cliente HTTP `contasReceberApi` em `frontend/src/services/api.js`.

## Banco de dados

A implementação usa o modelo Prisma `TituloReceber`, mapeado para a tabela existente `TITULOR`. Não foi criada migration nem executado qualquer comando de escrita no PostgreSQL. A validação de compatibilidade com o banco real permanece pendente até uma conexão de homologação.
