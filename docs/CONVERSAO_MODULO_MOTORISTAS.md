# Conversão do módulo Motoristas

## Fontes Django consultadas

- `apps/dashboard/models.py`: modelo `Motorista` e tabela física `MOTORISTA`.
- `apps/dashboard/forms.py`: `MotoristaForm`.
- `apps/dashboard/views.py`: listagem, criação, edição e exclusão.
- `config/urls.py`: quatro rotas do módulo.
- `templates/motoristas/lista.html`.
- `templates/motoristas/formulario.html`.
- `templates/motoristas/excluir.html`.

## Estrutura preservada

| Campo | Coluna | Tipo/limite | Obrigatório |
|---|---|---:|---|
| id | ID | BigAutoField | Sim, chave primária |
| nome | NOME | varchar(40) | Sim |
| rg | RG | varchar(20) | Não |
| cpf | CPF | varchar(14) | Não |
| telefone | TELEFONE | varchar(20) | Não |
| rua | RUA | varchar(100) | Não |
| bairro | BAIRRO | varchar(60) | Não |
| cidade | CIDADE | varchar(60) | Não |
| fones | FONES | varchar(100) | Não |
| observacao | OBSERVACAO | text | Não |

O modelo Django declara `managed = False`, `db_table = 'MOTORISTA'` e ordenação por `nome`, `id`. O schema Prisma existente mapeia a tabela e as colunas físicas.

## Regras Django convertidas

- Todos os campos do formulário são opcionais, exceto `nome`.
- O nome é removido de espaços externos e convertido para maiúsculas.
- CPF tem espaços externos removidos.
- A listagem pesquisa por nome, CPF, RG ou cidade, sem diferenciar maiúsculas/minúsculas.
- A listagem ordena por nome e ID e limita a exibição a 300 registros.
- A exclusão é bloqueada se o nome estiver referenciado em `VIAGEM.MOTORISTA` ou `ABASTECIMENTO.MOTORISTA`.
- Ao renomear um motorista vinculado, as referências em VIAGEM e ABASTECIMENTO são atualizadas na mesma transação.
- O Django bloqueia a renomeação quando há nomes duplicados e referências operacionais, pois os registros legados armazenam apenas o nome.
- Quando há vínculo operacional, o novo nome deve ter no máximo 20 caracteres, devido ao limite de `ABASTECIMENTO.MOTORISTA`.

## Endpoints criados

- `GET /api/motoristas?q=&page=`
- `GET /api/motoristas/:id`
- `POST /api/motoristas`
- `PUT /api/motoristas/:id`
- `DELETE /api/motoristas/:id`

## Limites desta entrega

O código do módulo foi implementado, mas depende do banco PostgreSQL real para testes integrados. Nenhum registro foi criado, atualizado ou removido durante a geração desta etapa. A API de exclusão e renomeação somente executará alterações quando for chamada pelo usuário em ambiente configurado.
