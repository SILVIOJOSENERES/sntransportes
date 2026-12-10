# Manual do Usuário — TRANSPORTE WEB

Este manual descreve as telas e os fluxos encontrados na versão atual do
TRANSPORTE WEB. Como o projeto ainda está em conversão do sistema original,
algumas telas podem estar disponíveis apenas por um botão de outra tela ou
pela rota indicada abaixo, e nem todo módulo aparece como atalho permanente no
menu.

## Sumário

1. [Acesso e navegação](#1-acesso-e-navegação)
2. [Cadastros](#2-cadastros)
3. [Operacional e frota](#3-operacional-e-frota)
4. [Financeiro](#4-financeiro)
5. [Relatórios](#5-relatórios)
6. [Sistema](#6-sistema)
7. [Dicas e solução de problemas](#7-dicas-e-solução-de-problemas)

## 1. Acesso e navegação

### Entrar no sistema — `/login`

1. Informe seu **usuário** e sua **senha**.
2. Clique em **Entrar no sistema**.
3. Se os dados estiverem incorretos, a tela apresentará uma mensagem. Use as
   credenciais fornecidas pelo responsável pelo sistema.
4. O link **Personalizar cores** permite escolher a aparência antes de entrar.

O acesso às telas operacionais exige uma sessão autenticada. Se a sessão
expirar, o sistema retorna à tela de acesso e, após entrar, tenta abrir a tela
que você estava consultando.

### Painel principal — `/`

O painel apresenta atalhos para as áreas de cadastros, operação, financeiro,
sistema e relatórios. Os cartões levam a pontos de entrada dessas áreas; use
também os grupos da navegação lateral para abrir os módulos disponíveis.

### Navegação lateral e barra superior

- **Cadastros:** alunos, clientes, escolas, motoristas, veículos, credores e
  usuários; também contém atalhos para viagens, recibos e boletos de alunos.
- **Relatórios:** títulos a receber e a pagar, alunos, aniversariantes e
  viagens.
- **Sistema:** cadastro da empresa e personalização de cores.
- Em telas estreitas, use o botão de menu para abrir a navegação lateral.
- A barra superior contém o atalho **Personalizar cores**.
- No rodapé lateral, o usuário conectado pode conferir seu nome e perfil e
  clicar em **Sair** para encerrar a sessão.

Os grupos **Cadastros**, **Relatórios** e **Sistema** podem estar recolhidos.
Clique no nome do grupo para expandi-lo. Algumas telas listadas neste manual
não possuem atalho fixo no menu; seus caminhos estão informados junto ao nome
da tela.

Na versão atual, alguns destinos são mais fáceis de acessar por suas rotas
específicas. Por exemplo, a tela operacional de **Contas a receber** é
`/financeiro/contas-a-receber`; o cartão **Financeiro** do painel aponta para
`/financeiro/receber`, que pode exibir a página genérica de módulo em conversão.
Para Produtos, Serviços, Abastecimentos e Estoque, use os caminhos específicos
listados nas respectivas seções deste manual.

### Padrão das telas de listagem

Nas listagens, use o campo de pesquisa ou os filtros disponíveis e clique em
**Pesquisar**, **Filtrar** ou **Aplicar filtros**. **Limpar** remove os filtros
informados; **Atualizar** recarrega os dados. Quando houver paginação, use
**Anterior** e **Próxima**. Os ícones de lápis e lixeira normalmente permitem
editar e excluir um registro. Confirme os dados antes de salvar ou excluir.

## 2. Cadastros

### Alunos — `/cadastros/alunos`

Lista os alunos cadastrados. Pesquise pelo texto disponível na tela, atualize a
listagem e use a paginação. **Novo aluno** abre o formulário. Nas ações de cada
linha, é possível editar, abrir o contrato de transporte e excluir o cadastro.

### Novo aluno / Editar aluno — `/cadastros/alunos/novo` e
`/cadastros/alunos/:codigo/editar`

O formulário organiza os dados em seções:

- **Cadastro** e identificação do aluno;
- **Dados dos alunos**;
- **Endereço e contato**;
- **Responsáveis**;
- **Contrato** e informações de transporte;
- **Observação**.

Preencha os campos obrigatórios, identificados com asterisco. Clique em
**Salvar cadastro** para gravar ou em **Cancelar/Voltar à lista** para sair sem
salvar. Alguns campos avançam para o próximo ao pressionar Enter.

### Contrato de transporte escolar — `/cadastros/alunos/:codigo/contrato`

Exibe o documento de contrato com os dados do aluno. Confira as informações e
use **Imprimir contrato** para abrir a impressão do navegador. Os controles de
navegação não fazem parte do documento impresso.

### Clientes — `/cadastros/clientes`

Lista e pesquisa clientes/responsáveis contratantes. **Novo cliente** abre o
formulário; as ações da listagem permitem editar, consultar as viagens
associadas e excluir.

### Novo cliente / Editar cliente — `/cadastros/clientes/novo` e
`/cadastros/clientes/:codigo/editar`

Informe os dados cadastrais, de contato e a observação. O código pode ser
automático ao criar um registro. Nome e tipo são obrigatórios. Use **Salvar
cliente** para confirmar ou **Cancelar/Voltar** para retornar.

### Viagens do cliente — `/cadastros/clientes/:codigo/viagens`

Apresenta as viagens vinculadas ao cliente selecionado. É uma consulta
contextual aberta a partir das ações do cadastro de clientes. Use a navegação
da própria tela para retornar à lista quando disponível.

### Escolas — `/cadastros/escolas`

Lista escolas atendidas pelo transporte. Pesquise, atualize, percorra as
páginas e use **Nova escola** para cadastrar. As ações da tabela permitem
editar ou excluir.

### Nova escola / Editar escola — `/cadastros/escolas/nova` e
`/cadastros/escolas/:codigo/editar`

Preencha os dados da escola, incluindo código e nome obrigatórios. Use **Salvar
escola** para gravar ou **Cancelar/Voltar à lista** para retornar.

### Motoristas — `/cadastros/motoristas`

Lista os motoristas e permite pesquisar, atualizar e paginar os resultados.
**Novo motorista** abre o cadastro. As ações da tabela permitem editar ou
excluir.

### Novo motorista / Editar motorista — `/cadastros/motoristas/novo` e
`/cadastros/motoristas/:id/editar`

Informe os dados pessoais, documentos e contatos nas seções do formulário.
Nome é obrigatório; observações podem ser incluídas na seção correspondente.
Use **Salvar motorista** para concluir.

### Veículos — `/cadastros/veiculos`

Consulta os veículos cadastrados. Pesquise, atualize, percorra a listagem e
use **Novo veículo**. Ações disponíveis: editar e excluir.

### Novo veículo / Editar veículo — `/cadastros/veiculos/novo` e
`/cadastros/veiculos/:codigo/editar`

Informe o **código** e o **nome do veículo**, ambos obrigatórios. Em edição, o
código existente identifica o registro. Clique em **Salvar veículo** para
gravar.

### Produtos e serviços — `/cadastros/produtos`

Catálogo de produtos, peças e serviços/oficinas. Use a pesquisa e as ações
disponíveis para atualizar, editar, excluir ou incluir um registro. A
classificação separa **Produto** de **Serviço / Oficina**.

### Novo produto/serviço / Editar — `/cadastros/produtos/novo` e
`/cadastros/produtos/:codigo/editar`

Informe código, nome e categoria obrigatórios. Também podem ser preenchidos
referência, marca, fornecedor/oficina, valor e observações. Em edição, o código
não pode ser alterado. O cadastro de produtos não deve ser confundido com o
saldo: as quantidades do estoque são controladas pelas movimentações.

### Credores — `/cadastros/credores`

Lista os credores usados nos lançamentos financeiros. Pesquise e use as ações
da tabela para atualizar, editar ou excluir. **Novo credor** abre o formulário.

### Novo credor / Editar credor — `/cadastros/credores/novo` e
`/cadastros/credores/:conta/editar`

Preencha os dados de identificação do credor e sua conta no plano de contas.
Os campos obrigatórios estão marcados na própria tela. Salve para disponibilizar
o credor nos lançamentos de contas a pagar.

### Usuários — `/cadastros/usuarios`

Exibe usuário, nome, e-mail, perfil e situação. **Atualizar** recarrega a
relação. A administração de contas — criar, editar e excluir — é reservada ao
perfil de superusuário. Um usuário pode alterar a própria senha pela ação
correspondente à sua linha.

No formulário de usuário, informe nome de usuário e dados de identificação,
perfil e situação. Uma nova senha deve ter pelo menos oito caracteres. Para
alterar a própria senha, informe a senha atual, a nova senha e a confirmação;
as duas novas senhas precisam coincidir. A própria conta não pode ser excluída
por essa tela.

## 3. Operacional e frota

### Viagens — `/operacional/viagens`

Lista viagens cadastradas e permite filtrar por texto e período. Use
**Atualizar**, **Filtrar** ou **Limpar** conforme necessário. **Nova viagem**
abre o formulário; as ações da linha permitem editar ou excluir. A consulta
também pode ser aberta pela ação de viagens de um cliente.

### Nova viagem / Editar viagem — `/operacional/viagens/nova` e
`/operacional/viagens/:codigo/editar`

Na seção **Identificação e itinerário**, informe os dados da viagem,
responsável/cliente, motorista, datas e horários, origem/destino e valores
disponíveis no formulário. Data e horário de retorno devem ser coerentes com a
saída. O total de quilômetros é calculado a partir das quilometragens
informadas e exibido como campo de leitura. Use **Salvar viagem** para gravar.

### Abastecimentos — `/operacional/abastecimentos`

Histórico de abastecimentos, quilometragem, consumo e custos por veículo. Use
os filtros de período e os filtros disponíveis na tela; atualize ou imprima o
relatório quando necessário. **Novo abastecimento** abre o lançamento. Ações
por registro permitem editar ou excluir.

### Novo abastecimento / Editar abastecimento —
`/operacional/abastecimentos/novo` e
`/operacional/abastecimentos/:id/editar`

Selecione o veículo e preencha data, quilometragem e quantidade de litros;
informe também o motorista, fornecedor e valores quando aplicável. O sistema
calcula a quilometragem percorrida e o valor por litro quando há dados
suficientes. Confira os cálculos antes de usar **Gravar abastecimento**.

### Serviços de manutenção — `/operacional/servicos`

Histórico de manutenções, custos e agendamentos por veículo. Pesquise e filtre
os registros, atualize a lista e use **Imprimir** para gerar a versão de
impressão. **Novo serviço** abre o formulário; também é possível editar ou
excluir um lançamento.

### Novo serviço / Editar serviço — `/operacional/servicos/novo` e
`/operacional/servicos/:id/editar`

Informe veículo, datas, dados da execução, quilometragem, custos de mão de
obra, peças/quantidade e fornecedor. Se desejar, preencha o próximo serviço
programado e observações. Use **Gravar serviço** para salvar.

### Estoque — `/operacional/estoque`

Mostra o saldo calculado por produto a partir das entradas, saídas e ajustes
registrados; também apresenta as movimentações recentes. Pesquise produtos,
atualize, abra **Histórico**, crie uma movimentação ou abra **Configurar** para
definir os parâmetros de estoque de um produto.

O cadastro de produto continua separado do controle de saldo. Uma correção de
quantidade deve ser registrada como movimentação, não alterando o cadastro do
produto.

### Histórico de movimentações — `/operacional/estoque/movimentos`

Consulta as entradas, saídas e ajustes por produto. Use os filtros disponíveis
e **Atualizar** para recarregar. **Nova movimentação** abre o lançamento; use
**Voltar ao estoque** para retornar ao saldo geral.

### Nova movimentação de estoque —
`/operacional/estoque/movimentos/nova`

Selecione o produto, o tipo de movimento e a data; informe quantidade e,
quando aplicável, valor unitário, documento/nota, fornecedor e observação. Os
tipos incluem entrada, saída e ajuste positivo ou negativo. Quantidade deve ser
maior que zero. Clique em **Gravar movimentação** para atualizar o histórico e
o saldo.

### Parâmetros do produto — `/operacional/estoque/produto/:codigo/configurar`

Exibe o produto selecionado e permite ajustar os parâmetros do controle de
estoque, incluindo o estoque mínimo. O estoque mínimo não pode ser negativo.
Use **Salvar parâmetros** para gravar ou **Cancelar** para retornar ao estoque.

## 4. Financeiro

### Contas a receber — `/financeiro/contas-a-receber`

Lista títulos de alunos e clientes, inclusive cobranças relacionadas às
viagens. Use a pesquisa e filtros de origem/situação disponíveis, atualize e
percorra as páginas. **Novo título** cria um lançamento; as ações da linha
permitem editar ou excluir.

### Novo título a receber / Editar — `/financeiro/contas-a-receber/novo` e
`/financeiro/contas-a-receber/:id/editar`

Selecione a origem do título e informe o responsável, referência, vencimento,
valor e demais dados solicitados. O ano de referência pode ser preenchido pelo
sistema. Data de pagamento e valor pago registram a quitação; o saldo é
calculado com base no valor do título menos o valor pago. Confira antes de
salvar.

### Contas a pagar — `/financeiro/contas-a-pagar`

Consulta despesas lançadas por credor. Use filtros de texto, credor e situação
para localizar títulos; **Atualizar** recarrega a lista e **Limpar** remove os
filtros. A tela permite abrir a lista de credores, criar título para um credor
e editar ou excluir lançamentos.

### Novo título a pagar / Editar — `/financeiro/contas-a-pagar/credor/:conta/novo`
e `/financeiro/contas-a-pagar/:id/editar`

Com o credor selecionado, informe documento, vencimento, pagamento, valor real,
valor pago e referência, conforme necessário. Salve para registrar o
lançamento. O cadastro do credor deve existir antes de abrir um título
associado.

### Credores e títulos — `/cadastros/credores` e
`/financeiro/credores/:conta/titulos`

Na lista de credores, escolha a ação de títulos para consultar os lançamentos
daquele credor. Nessa tela é possível abrir um novo título ou editar um já
cadastrado.

### Novo título do credor / Editar —
`/financeiro/credores/:conta/titulos/novo` e
`/financeiro/credores/:conta/titulos/:id/editar`

Preencha os dados do título para o credor selecionado e clique em **Salvar
título**. Use **Voltar aos títulos** ou **Cancelar** para retornar à relação do
credor.

### Boletos / documentos de cobrança — `/financeiro/boletos`

Esta tela administra uma fila de documentos de cobrança baseada nos títulos
dos alunos:

1. Localize e selecione um aluno.
2. Consulte os títulos disponíveis e adicione um título individualmente ou
   todos à fila.
3. Pesquise a fila, remova um documento ou esvazie-a quando necessário.
4. Use **Imprimir fila** para revisar os documentos e iniciar a impressão.

**Baixa por documento** leva à consulta pelo número do documento. A fila de
impressão não substitui a conferência do título e do pagamento.

### Impressão da fila — `/financeiro/boletos/imprimir`

Apresenta os documentos preparados na fila, com vencimento, valor e linhas de
informação. Confira a quantidade e os valores antes de clicar em **Imprimir**.
Use **Voltar** para retornar à tela da fila.

### Baixa por número do documento — `/financeiro/boletos/baixa`

Informe o número do documento e clique em **Pesquisar**. Confira o título
localizado e os dados apresentados antes de confirmar a baixa. Se já estiver
marcado como pago, a tela informa essa situação.

### Boletos dos alunos — `/financeiro/boletos-alunos`

Localize o aluno por nome, matrícula ou código e selecione-o para consultar
seus títulos. A tela permite:

- gerar títulos informando mês inicial, ano e quantidade de meses;
- registrar pagamento com número do documento e data de pagamento;
- excluir um título, após confirmação;
- filtrar período e situação para preparar e imprimir o relatório do aluno.

Se um mês já tiver título, o sistema informa que ele foi ignorado durante a
geração. Confira aluno, vencimentos e valores antes de confirmar pagamentos ou
exclusões.

### Recibo — `/financeiro/recibo`

Preencha quem pagou (**Recebi de**), o valor, o valor por extenso, a referência
e, se necessário, uma observação. Use **Imprimir recibo**. O documento utiliza
os dados cadastrados da empresa quando disponíveis. Revise os dados antes de
imprimir.

## 5. Relatórios

### Relatórios gerenciais — `/relatorios/gerenciais`

Selecione veículo e período e clique em **Aplicar filtros**. A tela consolida:

- custo com combustível e quantidade de abastecimentos;
- custo com manutenção e quantidade de serviços;
- custo operacional registrado;
- consumo médio ponderado, litros e quilômetros;
- despesas agrupadas por veículo;
- composição de manutenção entre mão de obra e peças;
- produtos abaixo do estoque mínimo.

O período e o veículo filtram abastecimentos e serviços. A posição de estoque
é atual e não é alterada pelos filtros de período. Use **Exportar CSV** para
baixar os dados e **Imprimir** para gerar a versão de impressão. **Limpar**
remove os filtros.

### Relatório de títulos a receber — `/relatorios/titulos-a-receber`

Informe data inicial e final e escolha a situação (abertos, pagos ou todos).
Clique em **Imprimir** para carregar e imprimir os títulos de alunos no período
selecionado. Confira o período e a situação antes de gerar.

### Relatório de títulos a pagar — `/relatorios/titulos-a-pagar`

Informe data inicial e final e escolha abertos, pagos ou todos. Use **Imprimir**
para gerar o relatório do período.

### Relatório de alunos — `/relatorios/alunos`

Filtre os alunos por localização e vínculo de transporte, como bairro, escola,
veículo e situação, conforme os campos apresentados. Use **Limpar** para
remover os filtros e a paginação para percorrer o resultado. O relatório pode
ser impresso pela ação exibida na tela.

### Alunos aniversariantes — `/relatorios/alunos-aniversariantes`

Consulte aniversários usando os filtros de período/datas e situação
disponíveis. A comparação considera dia e mês, sem exigir o mesmo ano de
nascimento. Use **Limpar**, a paginação e **Imprimir** conforme necessário.

### Relatório de viagens — `/relatorios/viagens`

Informe período obrigatório e, quando desejado, filtre por veículo ou
motorista. Clique em **Gerar relatório**. Navegue pelos resultados paginados e
use **Imprimir** para produzir a versão de impressão. O relatório apresenta
dados das viagens e valores pagos/restantes conforme os registros.

### Relatórios do sistema original — `/relatorios/:tipo`

Esta rota apresenta relatórios legados conforme o tipo solicitado. Os filtros
variam por relatório e podem incluir período, escola ou credor. Depois de
selecionar os filtros, gere o relatório; use **Limpar**, **Exportar CSV** ou
**Imprimir** quando essas ações estiverem disponíveis na tela.

## 6. Sistema

### Cadastro da empresa — `/sistema/empresa`

Consulte e atualize os dados institucionais apresentados em seções. Clique em
**Atualizar** para recarregar os valores. Após editar, use **Salvar dados da
empresa**. **Descartar alterações** recarrega os dados salvos; use-o antes de
salvar se quiser cancelar as mudanças atuais.

Os dados da empresa também podem ser usados na identificação de recibos e
relatórios.

### Personalização de cores — `/sistema/personalizacao`

A tela apresenta dez opções com prévia:

- Azul clássico;
- Netflix;
- Amazon;
- Globo.com;
- Oceano;
- Floresta;
- Aurora;
- Pôr do sol;
- Rubi;
- Grafite.

Clique em um cartão para aplicar o tema imediatamente. A opção selecionada fica
marcada. A preferência é salva no armazenamento local do navegador e reaplicada
nos próximos acessos feitos no mesmo navegador e perfil. Ela não é sincronizada
automaticamente entre navegadores ou computadores. A personalização também
pode ser aberta pelo link da tela de acesso.

## 7. Dicas e solução de problemas

- Campos com **\*** são obrigatórios. Leia as mensagens exibidas antes de
  tentar salvar novamente.
- Confirme datas, valores e registros relacionados antes de gravar
  pagamentos, títulos ou movimentações.
- A exclusão pede confirmação quando aplicável e pode ser irreversível.
- Use **Atualizar** se outra pessoa tiver alterado os dados desde que você
  abriu a tela.
- Se não encontrar um módulo no menu, verifique se o grupo lateral está
  expandido. Algumas telas em conversão não têm atalho permanente; use a rota
  indicada neste manual ou o botão relacionado de outra tela.
- Se uma tela pedir autenticação, entre com sua conta. Se não tiver acesso a
  uma operação administrativa, solicite ao superusuário do sistema.
- A opção de personalização pode ser usada antes do login. Se a preferência
  não permanecer, confira se o navegador permite armazenamento local e se
  você está usando o mesmo perfil do navegador.
- A impressão usa a janela de impressão do navegador. Confira a prévia, a
  impressora e o tamanho do papel antes de confirmar.

### Observação sobre módulos em conversão

Alguns caminhos genéricos podem exibir **Módulo em processo de conversão** em
vez de uma tela operacional completa. Nesses casos, use os caminhos específicos
listados neste manual quando estiverem implementados. A disponibilidade pode
variar conforme a versão instalada.
