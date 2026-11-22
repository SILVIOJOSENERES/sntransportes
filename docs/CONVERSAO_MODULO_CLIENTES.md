# Conversão do módulo Clientes

## Fonte Django analisada
- `apps/dashboard/models.py`: modelo `Cliente`, tabela `CLIENTE`.
- `apps/dashboard/forms.py`: `ClienteForm`.
- `apps/dashboard/views.py`: `clientes_list`, `cliente_create`, `cliente_update`, `cliente_delete`.
- `config/urls.py`: rotas `cadastros/clientes/`.
- `templates/clientes/lista.html`, `formulario.html` e `excluir.html`.

## Campos preservados
| Campo | Tipo/limite Django | Obrigatório no formulário |
|---|---|---|
| codigo | IntegerField | Sim |
| nome | CharField(40) | Sim |
| rua | CharField(60) | Não |
| bairro | CharField(20) | Não |
| cidade | CharField(20) | Não |
| estado | CharField(2) | Não |
| fone | CharField(14) | Não |
| celular | CharField(14) | Não |
| contato | CharField(20) | Não |
| cpf | CharField(20) | Não |
| rg | CharField(20) | Não |
| tipo | CharField(1) | Não |
| mesaniversario | IntegerField | Não |
| diaaniversario | IntegerField | Não |
| nascimento | DateField | Não |
| email | CharField(60) | Não |
| obs | CharField(200) | Não |

## Regras Django reproduzidas
- Código e nome são obrigatórios no formulário.
- Código duplicado é rejeitado.
- Todos os demais campos são opcionais.
- UF/estado é normalizada para maiúsculas no backend; comprimento máximo de 2.
- Dia do aniversário aceita de 1 a 30, conforme as opções do formulário Django.
- Mês do aniversário aceita de 1 a 12.
- Tipo tem limite de 1 caractere.
- Pesquisa por início do nome sem diferenciar maiúsculas/minúsculas; se o termo for numérico, também pesquisa por igualdade do código.
- Ordenação por nome e código; limite de 300 registros por página.
- Não foi criada regra automática que derive dia/mês do aniversário a partir de nascimento, pois ela não consta no ClienteForm/Views Django.

## Exclusão e vínculos
O template Django alerta para verificar títulos financeiros associados antes da exclusão. O backend não faz exclusão em cascata. Quando o Prisma identificar restrição de integridade, a API retorna conflito e orienta a verificar viagens e títulos financeiros.

## Endpoints criados
- `GET /api/clientes?q=&page=`
- `GET /api/clientes/:codigo`
- `POST /api/clientes`
- `PUT /api/clientes/:codigo`
- `DELETE /api/clientes/:codigo`

## Limites desta etapa
O código foi implementado a partir das fontes Django. Não foram inseridos ou alterados registros. A execução integrada depende de uma instância PostgreSQL de teste com o schema compatível e das dependências instaladas. Não executar `prisma migrate`, `db push` ou operações de escrita no banco original durante esta etapa.
