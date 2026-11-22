# Conversão do módulo Credores — Etapa 12

## Fonte Django utilizada

A implementação foi baseada exclusivamente nestes arquivos do projeto original:

- `apps/dashboard/models.py`: modelo `Planoconta`, tabela física `PLANOCONTA`.
- `apps/dashboard/forms.py`: `CredorForm`.
- `apps/dashboard/views.py`: `credores_list`, `credor_create`, `credor_update` e `credor_delete`.
- `templates/credores/lista.html`.
- `templates/credores/formulario.html`.
- `templates/credores/excluir.html`.

## Campos convertidos

| Campo Django | Coluna PostgreSQL | Tipo / limite |
|---|---|---|
| `conta` | `CONTA` | Inteiro, chave primária |
| `descricao` | `DESCRICAO` | Texto, 40 |
| `razaosocial` | `RAZAOSOCIAL` | Texto, 40 |
| `rua` | `RUA` | Texto, 60 |
| `bairro` | `BAIRRO` | Texto, 30 |
| `cidade` | `CIDADE` | Texto, 30 |
| `uf` | `UF` | Texto, 2 |
| `cep` | `CEP` | Texto, 10 |
| `fone` | `FONE` | Texto, 14 |
| `fax` | `FAX` | Texto, 14 |
| `celular` | `CELULAR` | Texto, 14 |
| `email` | `EMAIL` | Texto, 60 |
| `contato` | `CONTATO` | Texto, 30 |
| `site` | `SITE` | Texto, 60 |

## Regras preservadas

- `conta` e `descricao` são os únicos campos obrigatórios no `CredorForm`.
- A descrição é removida de espaços no início e no fim (`strip`), sem conversão automática para maiúsculas.
- A listagem é ordenada por `descricao` e `conta`, e exibe no máximo 300 registros.
- A pesquisa considera `descricao` e `razaosocial`; quando o termo é numérico, também pesquisa `conta`.
- Na inclusão, o Django sugere `MAX(conta) + 1`.
- A inclusão usa `pg_advisory_xact_lock(734921)` para serializar a criação concorrente e verifica duplicidade do código.
- A edição utiliza a chave atual na URL e permite atualizar os campos do formulário, inclusive `conta`.
- A exclusão é bloqueada quando existe qualquer registro em `TITULOP` com `CONTA` igual ao código do credor. A mensagem original foi mantida.

## Implementação JavaScript

- API: `GET /api/credores`, `GET /api/credores/proximo-codigo`, `GET /api/credores/:conta`, `POST /api/credores`, `PUT /api/credores/:conta`, `DELETE /api/credores/:conta`.
- Serviço: `backend/src/services/credor.service.js`.
- Controller: `backend/src/controllers/credor.controller.js`.
- Rotas: `backend/src/routes/credor.routes.js`.
- Vue: `CredoresView.vue` e `CredorFormView.vue`.

## Observações de compatibilidade

- O código utiliza os modelos Prisma existentes `planoconta` e `tituloPagar`, sem adicionar tabelas ou campos.
- A exclusão consulta `TITULOP.CONTA` dentro de uma transação antes de apagar `PLANOCONTA`.
- A implementação não executa migrações, introspecção ou gravações no banco durante a geração deste pacote.
- A validação de código inteiro positivo também é aplicada no backend para corresponder ao `min="1"` do campo HTML original. O formulário Django definia esse mínimo no widget, não em um método `clean_conta` específico.
