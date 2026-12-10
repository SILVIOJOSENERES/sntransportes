# Conversão do módulo Boletos — Etapa 15

## Fontes Django examinadas

- `apps/dashboard/models.py`: `Aluno`, `TituloReceber` e `BoletoFila`.
- `apps/dashboard/views.py`: `boletos_list`, `_linhas_boleto`, `boleto_adicionar_titulo`, `boleto_adicionar_todos`, `boleto_excluir`, `boletos_limpar`, `boletos_imprimir`, `boleto_baixa_busca` e `boleto_baixa_confirmar`.
- `templates/boletos/lista.html`, `templates/boletos/imprimir.html` e `templates/boletos/baixa.html`.
- `RELATORIO_MODULO_BOLETOS.md`, que documenta a rotina legada do SnTransEscolar.

## Escopo e semântica preservados

A tabela física `BOLETO` é uma fila de impressão de documentos de cobrança, com `VENCIMENTO`, `VALOR`, `LINHA1` e `LINHA2`. Não é uma integração bancária nem um cadastro de boletos registrados. A versão web usa a impressão do navegador, equivalente funcional à impressão local descrita no relatório legado.

A fila permite listar/pesquisar, adicionar um título individual, adicionar em lote todos os títulos do aluno que tenham vencimento e valor, remover um item, limpar toda a fila e imprimir por vencimento/ID. O código Django filtra os títulos por `TITULOR.ALUNO`; embora o texto do template mencione títulos do tipo A, a consulta efetiva da view não aplica filtro por `TIPO`, portanto a conversão reproduz a consulta da view do SnTransEscolar sem acrescentar esse filtro.

As linhas de identificação seguem `_linhas_boleto`: responsável preferencialmente pai, depois mãe, depois aluno; CPF correspondente ao responsável escolhido; veículo; endereço, bairro, cidade e UF. Cada linha é limitada a 80 caracteres.

A rotina de baixa procura o primeiro título correspondente a `DOC` e `ALUNO`, na ordenação padrão do modelo (`VENCIMENTO`, `ID`). Se ainda não tiver data de pagamento, atualiza `PAGAMENTO` para a data local de Recife e `VALORPAGO` para `VALORREAL`, realizando baixa integral. Não há comunicação com banco.

## Arquivos criados

### Backend
- `backend/src/services/boleto.service.js`
- `backend/src/controllers/boleto.controller.js`
- `backend/src/routes/boleto.routes.js`
- Registro da rota `/api/boletos` em `backend/src/app.js`.

### Frontend
- `frontend/src/views/financeiro/boletos/BoletosView.vue`
- `frontend/src/views/financeiro/boletos/BoletoBaixaView.vue`
- `frontend/src/views/financeiro/boletos/BoletosImprimirView.vue`
- Métodos `boletosApi` em `frontend/src/services/api.js`.
- Rotas Vue para fila, baixa e impressão em `frontend/src/router/index.js`.

## Endpoints

- `GET /api/boletos?q=&aluno=` — fila, alunos e títulos do aluno selecionado.
- `POST /api/boletos/titulo/:tituloId/adicionar` — adicionar título individual.
- `POST /api/boletos/aluno/:alunoCodigo/adicionar-todos` — adicionar títulos elegíveis em lote.
- `DELETE /api/boletos/:id` — remover item da fila.
- `DELETE /api/boletos/limpar` — limpar fila.
- `GET /api/boletos/imprimir` — dados ordenados para impressão.
- `GET /api/boletos/baixa?doc=&aluno=` — localizar título para baixa.
- `POST /api/boletos/baixa/:id/confirmar` — baixa integral.

## Banco e validação

O módulo utiliza os modelos Prisma `BoletoFila`, `TituloReceber` e `Aluno`, sem acrescentar colunas físicas nem executar migrations. O identificador `BOLETO.ID` foi alinhado para `BigInt`, conforme `BigAutoField` no Django e `BIGINT` no script SQL original. Nenhum comando foi executado para inserir, alterar ou excluir registros durante a geração desta etapa. As operações de gravação estão apenas implementadas nos endpoints para uso posterior pela aplicação.

Validação realizada nesta etapa: `node --check` nos arquivos JavaScript do serviço, controller, router e registro do Express. A compilação Vite/Vue e os testes integrados PostgreSQL ainda precisam ser executados em ambiente de homologação.
