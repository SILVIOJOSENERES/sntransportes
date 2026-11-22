# Conversão do módulo Alunos — Django para Vue/Node/Prisma

## Fonte Django consultada

- `apps/dashboard/models.py`: modelo `Aluno`, tabela física `ALUNO`.
- `apps/dashboard/forms.py`: `AlunoForm` e suas extensões para seleção de escola e veículo.
- `apps/dashboard/views.py`: listagem, criação, atualização e exclusão de alunos.
- `config/urls.py`: rotas `/cadastros/alunos/`, `/novo/`, `/<codigo>/editar/` e `/<codigo>/excluir/`.
- `templates/alunos/lista.html`, `formulario.html` e `excluir.html`.

## Funcionalidades implementadas nesta etapa

- Listagem ordenada por nome e código.
- Pesquisa por nome sem diferenciar maiúsculas/minúsculas e por código numérico.
- Limite de 300 registros por página, com paginação no novo frontend.
- Consulta dos registros existentes de escolas e veículos para preencher os seletores.
- Inclusão, edição e exclusão de alunos.
- Validação de código inteiro e único.
- Nome obrigatório.
- UF convertida para maiúsculas e validada com duas letras.
- Campos com limites de caracteres alinhados aos `max_length` do modelo Django.
- Campos de data para nascimento do aluno e dos alunos vinculados.
- Campos de vencimento com opções de 01 a 30.
- Sincronização de `ESCOLACODIGO`/`ESCOLANOME` com a escola selecionada.
- Sincronização de `VEICULOCODIGO`/`VEICULONOME` com o veículo selecionado.
- Regra preservada do `AlunoForm.save()`: `DIA`, `MES` e `ANO` são derivados de `NASCIMENTO`.
- Ao apagar, o frontend solicita confirmação antes de enviar a operação DELETE.

## Rotas da API

| Método | Rota | Operação |
|---|---|---|
| GET | `/api/alunos?q=&page=` | Lista e pesquisa |
| GET | `/api/alunos/opcoes-formulario` | Lista escolas e veículos para os seletores |
| GET | `/api/alunos/:codigo` | Consulta um aluno |
| POST | `/api/alunos` | Cadastra um aluno |
| PUT | `/api/alunos/:codigo` | Atualiza um aluno |
| DELETE | `/api/alunos/:codigo` | Exclui um aluno |

## Campos presentes no formulário Django

`codigo`, `nome`, `rua`, `complemento`, `bairro`, `cidade`, `uf`, `cep`, `fone1`, `fone2`, `celular`, `email`, `nascimento`, `cpf`, `rg`, `painome`, `pacpf`, `maenome`, `maecpf`, `situacao`, `valor`, `diadevencimento`, `serie`, `periodo`, `turno`, `aluno2`, `serie2`, `nascimento2`, `diadevencimento2`, `aluno3`, `serie3`, `nascimento3`, `diadevencimento3`, seleção de escola, seleção de veículo e `obs`.

Os campos físicos `ESCOLACODIGO`, `ESCOLANOME`, `VEICULOCODIGO` e `VEICULONOME` são preenchidos pelo backend a partir das opções selecionadas, conforme o formulário Django.

## Proteção dos dados e limitações atuais

- Nenhum registro foi inserido, alterado ou excluído durante a preparação desta etapa.
- Nenhuma conexão com o PostgreSQL foi aberta nesta etapa.
- O código da API está preparado para executar operações quando o ambiente for configurado e iniciado pelo responsável.
- O servidor Node foi limitado a `127.0.0.1` nesta fase.
- A autenticação e as permissões equivalentes a `@login_required` ainda precisam ser migradas antes de disponibilizar a API em rede ou produção.
- As operações não foram testadas contra o PostgreSQL real, pois não foi fornecido acesso ao banco, conforme a orientação de trabalhar apenas com o código Django neste momento.
- A validação de integridade referencial deve ser complementada com o restante do código Django e com as constraints reais do banco antes da homologação.
