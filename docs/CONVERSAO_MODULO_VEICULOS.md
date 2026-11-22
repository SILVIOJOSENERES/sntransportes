# Conversão do módulo Veículos — Etapa 6

## Fonte Django consultada

- `apps/dashboard/models.py`: modelo `Veiculo`.
- `apps/dashboard/forms.py`: `VeiculoForm`.
- `apps/dashboard/views.py`: `veiculos_list`, `veiculo_create`, `veiculo_update` e `veiculo_delete`.
- `templates/veiculos/lista.html`.
- `templates/veiculos/formulario.html`.
- `templates/veiculos/excluir.html`.

## Modelo legado

Tabela física: `VEICULO`

| Campo Django | Coluna PostgreSQL | Tipo/regra |
|---|---|---|
| `codigo` | `CODIGO` | Inteiro, chave primária |
| `nome` | `NOME` | Texto, máximo de 20 caracteres |

O formulário Django marca `codigo` e `nome` como obrigatórios. O código deve ser único.

## Funcionalidades convertidas

- Listagem ordenada por código crescente.
- Pesquisa pelo nome, sem diferenciar maiúsculas/minúsculas, ou pelo código numérico.
- Limite de 300 registros por página.
- Inclusão, edição e exclusão.
- Validação de código numérico, nome obrigatório, limite de 20 caracteres e código duplicado.
- Mensagem de bloqueio da exclusão se houver vínculo em `ALUNO.VEICULOCODIGO`, `SERVICO.CODIGOVEICULO` ou `ABASTECIMENTO.CODIGOVEICULO`.

## Compatibilidade com o legado

O Django não atualiza automaticamente os dados históricos de aluno, serviço e abastecimento quando o nome/código do cadastro do veículo é alterado. A implementação JavaScript também não realiza sincronização desses registros ao editar o veículo.

O bloqueio de exclusão reproduz a consulta feita no Django. A verificação e a exclusão são agrupadas em uma transação no Prisma.

## Arquivos criados/alterados

Backend:
- `src/services/veiculo.service.js`
- `src/controllers/veiculo.controller.js`
- `src/routes/veiculo.routes.js`
- `src/app.js` (registro da rota `/api/veiculos`)

Frontend:
- `src/views/veiculos/VeiculosView.vue`
- `src/views/veiculos/VeiculoFormView.vue`
- `src/services/api.js` (cliente `veiculosApi`)
- `src/router/index.js` (rotas do módulo)

## Segurança operacional

Não foi executada nenhuma conexão com o PostgreSQL, consulta de dados, inserção, atualização ou exclusão. Não foram executados `prisma migrate`, `prisma db push` nem `prisma db pull`.
