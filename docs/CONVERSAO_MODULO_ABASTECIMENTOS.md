# Conversão do módulo Abastecimentos

## Fonte Django utilizada

A implementação foi baseada nos seguintes arquivos do projeto original:

- `apps/dashboard/models.py`: modelo `Abastecimento` e modelo `Veiculo`.
- `apps/dashboard/forms.py`: `AbastecimentoForm`.
- `apps/dashboard/views.py`: `abastecimentos_list`, `abastecimento_create`, `abastecimento_update` e `abastecimento_delete`.
- `templates/abastecimentos/lista.html`.
- `templates/abastecimentos/formulario.html`.
- `templates/abastecimentos/excluir.html`.

## Campos do modelo Django preservados

| Campo físico | Campo Django | Tipo / limite |
|---|---|---|
| `ID` | `id` | BigAutoField / PostgreSQL BIGINT, chave primária |
| `DATA` | `data` | DateField, opcional no modelo e obrigatório no formulário |
| `CODIGOVEICULO` | `codigoveiculo` | IntegerField |
| `NOMEVEICULO` | `nomeveiculo` | CharField(20) |
| `KMINICIAL` | `kminicial` | IntegerField |
| `KMFINAL` | `kmfinal` | IntegerField, obrigatório no formulário |
| `KMPERCORRIDO` | `kmpercorrido` | IntegerField |
| `VALORTOTAL` | `valortotal` | DecimalField(18,2), obrigatório no formulário |
| `VALORLITRO` | `valorlitro` | DecimalField(18,2) |
| `QTDLITRO` | `qtdlitro` | DecimalField(18,2), obrigatório no formulário |
| `FORNECEDOR` | `fornecedor` | CharField(40) |
| `MOTORISTA` | `motorista` | CharField(20) |

O `ID` técnico é mapeado como `BigInt` no Prisma, em conformidade com o tipo `BIGINT` indicado no SQL do projeto. O campo `veiculo` do formulário Django é uma seleção do modelo `Veiculo`, não uma coluna de `ABASTECIMENTO`. Ao salvar, o Django copia `Veiculo.codigo` para `CODIGOVEICULO` e `Veiculo.nome` para `NOMEVEICULO`. O campo `motorista` é texto livre no Django; por isso, a conversão também o mantém como texto, sem criar vínculo artificial com `MOTORISTA`.

## Regras Django reproduzidas

- Data, veículo, KM atual, quantidade de litros e valor total são obrigatórios no formulário.
- Ao incluir, o código e o nome do veículo selecionado são copiados para o abastecimento.
- Ao incluir sem KM anterior informado, o sistema usa o maior `KMFINAL` já registrado para o mesmo veículo; se não houver histórico, utiliza zero.
- `KMPERCORRIDO` é calculado como `KMFINAL - KMINICIAL` quando ambos existem.
- `VALORLITRO` é calculado como `VALORTOTAL / QTDLITRO`, arredondado para duas casas; fica nulo quando litros não são positivos ou os valores necessários não estão disponíveis.
- Edição recalcula quilometragem percorrida e valor por litro.
- A listagem aceita filtro por veículo, intervalo de datas e texto em nome do veículo, fornecedor ou motorista.
- A listagem apresenta até 300 registros, ordenados por data decrescente e ID decrescente.
- Os indicadores somam quantidade de registros, litros, custo e quilômetros percorridos.
- Exclusão solicita confirmação na interface.

## Implementação JavaScript

### Backend

- `backend/src/services/abastecimento.service.js`
- `backend/src/controllers/abastecimento.controller.js`
- `backend/src/routes/abastecimento.routes.js`

Rotas REST em `/api/abastecimentos`:

- `GET /` — listagem, filtros e indicadores.
- `GET /opcoes-formulario` — veículos e, opcionalmente, sugestão de KM anterior para um veículo.
- `GET /padroes` — data local padrão para o formulário.
- `GET /:id` — consulta individual.
- `POST /` — inclusão.
- `PUT /:id` — edição.
- `DELETE /:id` — exclusão.

### Frontend

- `frontend/src/views/abastecimentos/AbastecimentosView.vue`
- `frontend/src/views/abastecimentos/AbastecimentoFormView.vue`
- Rotas adicionadas em `frontend/src/router/index.js`.
- Cliente HTTP adicionado em `frontend/src/services/api.js`.

## Segurança e banco de dados

A implementação apenas adiciona código de aplicação. Não executa migrations, não cria tabelas e não insere, atualiza ou exclui registros. O model Prisma `Abastecimento` já existente é utilizado sem alteração da estrutura do PostgreSQL.

## Validação desta etapa

Foi realizada verificação sintática dos arquivos JavaScript com `node --check` e conferência estrutural do pacote. A compilação Vue, geração do Prisma Client e testes integrados dependem da instalação das dependências e de um ambiente PostgreSQL de homologação; não foram declarados como concluídos.
