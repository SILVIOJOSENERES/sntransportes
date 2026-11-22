# Conversão do módulo Escolas

## Fontes Django consultadas

- `apps/dashboard/models.py`: modelo `Escola`.
- `apps/dashboard/forms.py`: `EscolaForm`.
- `apps/dashboard/views.py`: `escolas_list`, `escola_create`, `escola_update`, `escola_delete`.
- `templates/escolas/lista.html`, `formulario.html` e `excluir.html`.
- `config/urls.py`: rotas `/cadastros/escolas/`.

## Estrutura de dados preservada

Modelo Django `Escola`, tabela física `ESCOLA`:

| Campo | Coluna PostgreSQL | Tipo Django | Limite |
|---|---|---|---:|
| codigo | CODIGO | IntegerField, chave primária | — |
| nome | NOME | CharField | 40 |
| rua | RUA | CharField | 40 |
| bairro | BAIRRO | CharField | 20 |
| cidade | CIDADE | CharField | 20 |
| uf | UF | CharField | 2 |
| fone1 | FONE1 | CharField | 14 |
| fone2 | FONE2 | CharField | 14 |
| contato | CONTATO | CharField | 14 |
| cargocontato | CARGOCONTATO | CharField | 20 |

Todos os campos do formulário são opcionais, exceto `codigo` e `nome`. O modelo declara `managed = False`; a conversão não cria nem altera a tabela.

## Regras Django convertidas

- Listagem ordenada por `codigo` crescente.
- Busca por trecho do nome, sem diferenciar maiúsculas/minúsculas (`icontains`).
- Quando o termo pesquisado é numérico, também procura código exato.
- A listagem exibe até 300 registros por página, mantendo o limite original de 300.
- Código duplicado é rejeitado.
- Nome é obrigatório.
- UF é convertida para maiúsculas.
- Limites de caracteres são validados no backend.
- O código pode ser alterado durante a edição, como permite o `ModelForm` Django.
- Exclusão é bloqueada quando há registros em `Aluno.escolacodigo` com o código da escola.

## Implementação JavaScript

Backend:

- `backend/src/services/escola.service.js`
- `backend/src/controllers/escola.controller.js`
- `backend/src/routes/escola.routes.js`
- Endpoint montado em `/api/escolas`.

Frontend:

- `frontend/src/views/escolas/EscolasView.vue`
- `frontend/src/views/escolas/EscolaFormView.vue`
- Rotas `/cadastros/escolas`, `/cadastros/escolas/nova` e `/cadastros/escolas/:codigo/editar`.

## Segurança operacional e validação pendente

Nenhum registro foi criado, atualizado ou excluído durante a geração desta etapa. Os testes de integração dependem de um PostgreSQL de desenvolvimento e de dependências instaladas. Não executar `prisma migrate` nem `prisma db push` contra o banco legado. Antes de habilitar escrita, validar o schema Prisma com a estrutura real do banco e criar backup conforme procedimento operacional do ambiente.
