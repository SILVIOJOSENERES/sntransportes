# Conversão do módulo Viagens — Etapa 8

## Fonte Django consultada

- `apps/dashboard/models.py`: modelo `Viagem` e seus campos físicos.
- `apps/dashboard/forms.py`: `ViagemForm`, campos, labels, widgets, validação de datas e seleção de veículo/motorista.
- `apps/dashboard/views.py`: `viagens_list`, `_proximo_codigo_viagem`, `viagem_create`, `viagem_update` e `viagem_delete`.
- `templates/viagens/lista.html`, `formulario.html` e `excluir.html`.
- `config/settings.py`: fuso horário `America/Recife`.

## Campos e mapeamento físico

| Campo de API / Prisma | Coluna PostgreSQL | Tipo Django |
|---|---|---|
| `codigo_viagem` | `CODIGOVIAGEM` | IntegerField / PK |
| `clienteCodigo` | `CODIGO` | ForeignKey para Cliente, `db_constraint=False` no Django |
| `data` | `DATA` | DateField |
| `nome` | `NOME` | CharField(40) |
| `origem` | `ORIGEM` | CharField(40) |
| `destino` | `DESTINO` | CharField(40) |
| `data_saida` | `DATASAIDA` | DateField |
| `data_chegada` | `DATACHEGADA` | DateField |
| `hora_saida` | `HORASAIDA` | CharField(10) |
| `hora_chegada` | `HORACHEGADA` | CharField(10) |
| `obs` | `OBS` | CharField(200) |
| `veiculo` | `VEICULO` | CharField(40) |
| `motorista` | `MOTORISTA` | CharField(40) |
| `forma` | `FORMA` | CharField(30) |
| `valor` | `VALOR` | DecimalField(18,2) |
| `roteiro` | `ROTEIRO` | CharField(500) |
| `valor_pago` | `VALORPAGO` | DecimalField(18,2) |
| `valor_restante` | `VALORRESTANTE` | DecimalField(18,2) |

## Regras convertidas

- O cliente é obrigatório; os demais campos do `ModelForm` são opcionais.
- A listagem permite busca por responsável/referência, origem, destino, motorista, veículo e nome do cliente; quando a busca é numérica, inclui código da viagem e código do cliente.
- A listagem aceita filtros `inicio` e `fim` aplicados à data de saída, ordena por `data_saida` e `codigo_viagem` decrescentes e limita a apresentação aos primeiros 300 registros, mantendo a contagem total.
- O código de viagem é calculado como `MAX(CODIGOVIAGEM)+1` sob advisory lock PostgreSQL `72419031`, conforme a view Django.
- Ao criar, `DATA` recebe a data local de `America/Recife` quando não informada.
- A data de retorno não pode ser anterior à data de saída.
- Veículo e motorista são selecionados nas tabelas de cadastro, mas a tabela VIAGEM armazena seus nomes em texto. O backend mantém essa representação legada.
- Se o responsável/referência estiver vazio, utiliza o nome do cliente, limitado a 40 caracteres.
- `VALORRESTANTE` é calculado por `VALOR - VALORPAGO`, com cálculo decimal em centavos para evitar imprecisão binária.
- A exclusão remove somente o registro da viagem, conforme a view Django fornecida.

## Arquivos adicionados

### Backend
- `backend/src/services/viagem.service.js`
- `backend/src/controllers/viagem.controller.js`
- `backend/src/routes/viagem.routes.js`
- Registro de `/api/viagens` em `backend/src/app.js`.

### Frontend
- `frontend/src/views/viagens/ViagensView.vue`
- `frontend/src/views/viagens/ViagemFormView.vue`
- Rotas Vue Router para listagem, inclusão e edição.
- Cliente `viagensApi` em `frontend/src/services/api.js`.

## Limitações de validação desta etapa

Foi feita revisão estática e verificação de sintaxe JavaScript. Não foram executados testes integrados contra PostgreSQL, não foi gerado Prisma Client com o banco real e não foi validado o build Vue com dependências instaladas. Nenhuma operação foi executada no banco de dados do usuário.
