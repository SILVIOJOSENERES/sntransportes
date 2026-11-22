# Conversão do módulo Serviços

## Referências Django analisadas

- `apps/dashboard/models.py`: modelo `Servico` e tabela física `SERVICO`.
- `apps/dashboard/forms.py`: `ServicoForm`.
- `apps/dashboard/views.py`: `servicos_list`, `servico_create`, `servico_update` e `servico_delete`.
- `templates/servicos/lista.html`.
- `templates/servicos/formulario.html`.
- `templates/servicos/excluir.html`.

## Campos preservados

`ID`, `CODIGOVEICULO`, `NOMEVEICULO`, `DATADOSERVICO`, `PROXIMOSERVICO`, `KMDOSERVICO`, `KMPROXIMOSERVICO`, `LOCALDOSERVICO`, `LOCALDACOMPRA`, `FORNECEDOR`, `REFERENCIA`, `MECANICOS`, `VALOR`, `OBS`, `TIPO`, `CODIGOPRODUTO`, `NOMEPRODUTO`, `CONCLUIDO`, `MAODEOBRA`, `PECAS`, `VALORPECAS`, `QTDCOMPRADA` e `QTDUTILIZADA`.

## Regras Django reproduzidas

- A listagem consulta somente `TIPO='S'`.
- O veículo é o único campo obrigatório do formulário.
- Na inclusão, `TIPO` recebe `S` e `CONCLUIDO` recebe `N` se não informado.
- A data do serviço inicia com a data local (`America/Recife`).
- Os filtros são veículo, situação, período inicial/final e texto livre.
- A pesquisa textual considera nome do veículo, local do serviço, fornecedor, mecânicos, peças e observações.
- A listagem é ordenada por data do serviço e ID em ordem decrescente, limitada aos primeiros 300 registros.
- O resumo apresenta quantidade, soma da mão de obra, soma do valor das peças e soma do valor total.
- O formulário permite selecionar um produto do cadastro cujo tipo seja `P`, espaço ou nulo.
- Ao selecionar produto, acrescenta ao texto `PECAS` o nome, referência e valor do produto, além de preencher `CODIGOPRODUTO` e `NOMEPRODUTO`.
- A inclusão de produto no serviço não altera automaticamente o estoque.
- Exclusão remove somente o registro de serviço selecionado, conforme a view Django original.

## Implementação JavaScript

- API: `GET /api/servicos`, `GET /api/servicos/opcoes-formulario`, `GET /api/servicos/padroes`, `GET /api/servicos/:id`, `POST /api/servicos`, `PUT /api/servicos/:id` e `DELETE /api/servicos/:id`.
- Backend: service, controller e rotas Express.
- Frontend: listagem, filtros, indicadores, impressão, formulário de inclusão e edição.
- Prisma utiliza o modelo `Servico` já presente no schema e os modelos existentes `Veiculo` e `Produto`.

## Limites da validação

Foram realizadas verificações sintáticas do JavaScript. Não foram executadas operações de escrita no PostgreSQL. Testes integrados dependem de uma instância de banco e ambiente de teste configurados. A compilação do Vue deve ser confirmada com as dependências instaladas.
