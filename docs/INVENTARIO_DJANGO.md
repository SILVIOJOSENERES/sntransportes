# Inventário técnico do TRANSPORTE WEB (fonte: ZIP enviado)

## Modelos Django encontrados

Foram encontrados 16 modelos no arquivo `apps/dashboard/models.py`: Aluno, Cliente, Viagem, Escola, Veiculo, Produto, Planoconta, Motorista, Abastecimento, Servico, EstoqueConfig, EstoqueMovimento, TituloReceber, TituloPagar, BoletoFila e Empresa.

Todas as classes declaram `managed = False`. Isso é uma instrução explícita para não deixar o Django administrar a criação/alteração das tabelas. A nova aplicação deve começar em modo de leitura da estrutura, sem executar migrações destrutivas.

## Rotas e operações encontradas

- `financeiro/credores/` → `credores_list`
- `financeiro/credores/novo/` → `credor_create`
- `financeiro/credores/<int:conta>/editar/` → `credor_update`
- `financeiro/credores/<int:conta>/excluir/` → `credor_delete`
- `financeiro/contas-a-pagar/` → `contas_pagar_list`
- `financeiro/contas-a-pagar/credor/<int:conta>/novo/` → `conta_pagar_create`
- `financeiro/contas-a-pagar/<int:titulo_id>/editar/` → `conta_pagar_update`
- `financeiro/contas-a-pagar/<int:titulo_id>/excluir/` → `conta_pagar_delete`
- `financeiro/boletos/` → `boletos_list`
- `financeiro/boletos/imprimir/` → `boletos_imprimir`
- `financeiro/boletos/titulo/<int:titulo_id>/adicionar/` → `boleto_adicionar_titulo`
- `financeiro/boletos/aluno/<int:aluno_codigo>/adicionar-todos/` → `boleto_adicionar_todos`
- `financeiro/boletos/<int:id>/excluir/` → `boleto_excluir`
- `financeiro/boletos/limpar/` → `boletos_limpar`
- `financeiro/boletos/baixa/` → `boleto_baixa_busca`
- `financeiro/boletos/baixa/<int:id>/confirmar/` → `boleto_baixa_confirmar`
- `cadastros/produtos/` → `produtos_list`
- `cadastros/produtos/novo/` → `produto_create`
- `cadastros/produtos/<int:codigo>/editar/` → `produto_update`
- `cadastros/produtos/<int:codigo>/excluir/` → `produto_delete`
- `cadastros/motoristas/` → `motoristas_list`
- `cadastros/motoristas/novo/` → `motorista_create`
- `cadastros/motoristas/<int:id>/editar/` → `motorista_update`
- `cadastros/motoristas/<int:id>/excluir/` → `motorista_delete`
- `cadastros/veiculos/` → `veiculos_list`
- `cadastros/veiculos/novo/` → `veiculo_create`
- `cadastros/veiculos/<int:codigo>/editar/` → `veiculo_update`
- `cadastros/veiculos/<int:codigo>/excluir/` → `veiculo_delete`
- `cadastros/escolas/` → `escolas_list`
- `cadastros/escolas/nova/` → `escola_create`
- `cadastros/escolas/<int:codigo>/editar/` → `escola_update`
- `cadastros/escolas/<int:codigo>/excluir/` → `escola_delete`
- `cadastros/clientes/` → `clientes_list`
- `cadastros/clientes/novo/` → `cliente_create`
- `cadastros/clientes/<int:codigo>/editar/` → `cliente_update`
- `cadastros/clientes/<int:codigo>/excluir/` → `cliente_delete`
- `cadastros/alunos/` → `alunos_list`
- `cadastros/alunos/novo/` → `aluno_create`
- `cadastros/alunos/<int:codigo>/editar/` → `aluno_update`
- `cadastros/alunos/<int:codigo>/excluir/` → `aluno_delete`
- `operacional/viagens/` → `viagens_list`
- `operacional/viagens/nova/` → `viagem_create`
- `operacional/viagens/<int:codigo_viagem>/editar/` → `viagem_update`
- `operacional/viagens/<int:codigo_viagem>/excluir/` → `viagem_delete`
- `operacional/servicos/` → `servicos_list`
- `operacional/servicos/novo/` → `servico_create`
- `operacional/servicos/<int:id>/editar/` → `servico_update`
- `operacional/servicos/<int:id>/excluir/` → `servico_delete`
- `operacional/abastecimentos/` → `abastecimentos_list`
- `operacional/abastecimentos/novo/` → `abastecimento_create`
- `operacional/abastecimentos/<int:id>/editar/` → `abastecimento_update`
- `operacional/abastecimentos/<int:id>/excluir/` → `abastecimento_delete`
- `relatorios/` → `relatorios_dashboard`
- `sistema/empresa/` → `empresa_config`
- `financeiro/receber/` → `receber_list`
- `financeiro/receber/novo/` → `receber_create`
- `financeiro/receber/<int:id>/editar/` → `receber_update`
- `financeiro/receber/<int:id>/excluir/` → `receber_delete`
- `estoque/` → `estoque_dashboard`
- `estoque/movimentos/` → `estoque_movimentos`
- `estoque/movimentos/novo/` → `estoque_movimento_create`
- `estoque/produto/<int:codigo>/configurar/` → `estoque_config`
- `modulo/<slug:slug>/` → `module_page`

## Views encontradas

- `dashboard`
- `module_page`
- `alunos_list`
- `aluno_create`
- `aluno_update`
- `aluno_delete`
- `clientes_list`
- `cliente_create`
- `cliente_update`
- `cliente_delete`
- `escolas_list`
- `escola_create`
- `escola_update`
- `escola_delete`
- `veiculos_list`
- `veiculo_create`
- `veiculo_update`
- `veiculo_delete`
- `motoristas_list`
- `motorista_create`
- `motorista_update`
- `motorista_delete`
- `abastecimentos_list`
- `abastecimento_create`
- `abastecimento_update`
- `abastecimento_delete`
- `servicos_list`
- `servico_create`
- `servico_update`
- `servico_delete`
- `produtos_list`
- `produto_create`
- `produto_update`
- `produto_delete`
- `_estoque_saldos`
- `estoque_dashboard`
- `estoque_movimentos`
- `estoque_movimento_create`
- `estoque_config`
- `_periodo_relatorio`
- `relatorios_dashboard`
- `viagens_list`
- `_proximo_codigo_viagem`
- `viagem_create`
- `viagem_update`
- `viagem_delete`
- `receber_list`
- `receber_create`
- `receber_update`
- `receber_delete`
- `credores_list`
- `credor_create`
- `credor_update`
- `credor_delete`
- `contas_pagar_list`
- `conta_pagar_create`
- `conta_pagar_update`
- `conta_pagar_delete`
- `boletos_list`
- `_linhas_boleto`
- `boleto_adicionar_titulo`
- `boleto_adicionar_todos`
- `boleto_excluir`
- `boletos_limpar`
- `boletos_imprimir`
- `boleto_baixa_busca`
- `boleto_baixa_confirmar`
- `empresa_config`

## Formulários encontrados

O arquivo `apps/dashboard/forms.py` contém formulários para alunos, clientes, escolas, veículos, motoristas, abastecimentos, serviços, produtos, movimentos/configuração de estoque, viagens, títulos a receber, credores, títulos a pagar e empresa.

## Regras de negócio que merecem preservação

- Listagens de alunos e clientes possuem pesquisa textual e por código, com limite de 300 registros na resposta HTML.
- Viagens possuem vínculo lógico com Cliente pelo campo físico `CODIGO`, enquanto `CODIGOVIAGEM` é a chave identificadora da viagem segundo comentário do próprio model.
- Contas a pagar calculam saldo como `VALORREAL - VALORPAGO` e filtram aberto, quitado e vencido.
- A tabela `BOLETO` é descrita no código como fila de impressão com `VENCIMENTO`, `VALOR`, `LINHA1` e `LINHA2`, não como cadastro de boleto bancário registrado.
- A baixa do título a receber atualiza `PAGAMENTO` e `VALORPAGO`.
- Estoque usa tabelas de extensão `ESTOQUE_CONFIG` e `ESTOQUE_MOVIMENTO`, separadas da tabela legada `PRODUTO`.
- A geração das linhas de impressão usa dados do responsável/aluno, veículo e endereço.

## Observações de modelagem

- O Django representa vários vínculos por códigos simples, sem `ForeignKey` declarado. Não se deve criar chaves estrangeiras no banco sem confirmação.
- O modelo `Viagem.cliente` é a única `ForeignKey` explícita no arquivo analisado, com `db_constraint=False`.
- Os campos `ID` de Motorista, Abastecimento, Serviço, EstoqueMovimento, TituloReceber, TituloPagar, BoletoFila e Empresa são tratados como chaves técnicas pelo código. A existência/tipo exato no PostgreSQL real não foi validada sem conexão ao banco.
- `Aluno.codigo`, `Cliente.codigo` e outros campos primários estão declarados com `null=True` no Django, embora uma chave primária no PostgreSQL não possa aceitar NULL. A representação Prisma exige PK não nula; confirmar o tipo e a constraint reais com introspecção quando houver conexão autorizada.

## Limites desta etapa

Este inventário foi produzido a partir do código Django presente no ZIP. Nenhum dado foi inserido, atualizado ou excluído. Nenhuma conexão ao PostgreSQL foi aberta e nenhuma migration foi executada.
