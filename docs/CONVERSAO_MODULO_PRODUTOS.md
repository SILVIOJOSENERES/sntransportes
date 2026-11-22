# Conversão do módulo Produtos e serviços

## Fonte Django consultada

- `apps/dashboard/models.py`: modelo `Produto`, tabela física `PRODUTO`.
- `apps/dashboard/forms.py`: `ProdutoForm`.
- `apps/dashboard/views.py`: `produtos_list`, `produto_create`, `produto_update` e `produto_delete`.
- `templates/produtos/lista.html`, `formulario.html` e `excluir.html`.
- `config/urls.py`: rotas `/cadastros/produtos/`.

## Campos preservados

| Campo físico | Tipo Django | Regra |
|---|---|---|
| CODIGO | IntegerField / PK | Obrigatório no formulário e único |
| NOME | CharField(40) | Obrigatório; removem-se espaços externos e salva em maiúsculas |
| REFERENCIA | CharField(20) | Opcional |
| FORNECEDOR | CharField(40) | Opcional |
| VALOR | DecimalField(18,2) | Opcional |
| OBS | CharField(500) | Opcional |
| MARCA | CharField(20) | Opcional |
| TIPO | CharField(1) | Obrigatório no formulário; `P` ou `S` |

## Regras da listagem

- Categoria padrão: `P`.
- `P`: inclui `TIPO='P'`, espaço ou nulo.
- `S`: inclui somente `TIPO='S'`.
- `TODOS`: não filtra por tipo.
- Pesquisa textual sem diferenciar maiúsculas/minúsculas em nome, referência, fornecedor, marca e observações.
- Ordenação por nome e código; exibe até 300 itens e informa o total encontrado.

## Regra de exclusão

O Django impede excluir um produto quando existe `SERVICO.CODIGOPRODUTO` igual ao código do produto. A API reproduz a verificação e retorna HTTP 409 quando houver vínculo.

## Limite funcional explicitado no Django

A tabela `PRODUTO` não possui quantidade/saldo de estoque. A listagem original declara expressamente que não realiza controle quantitativo de estoque. O controle de estoque é tratado em módulo separado.

## Arquivos Vue/Node criados

- Backend: `produto.service.js`, `produto.controller.js`, `produto.routes.js`.
- Frontend: `ProdutosView.vue`, `ProdutoFormView.vue`.
- Integração: `app.js`, `router/index.js`, `services/api.js`.

## Segurança da migração

Esta etapa não executou consultas de escrita no PostgreSQL, não inseriu registros e não alterou dados. Os endpoints CRUD só operarão no banco quando o sistema for configurado e executado pelo usuário.
