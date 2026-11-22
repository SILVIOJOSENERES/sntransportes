# Conversão do módulo Empresa

## Fonte Django consultada

- `apps/dashboard/models.py`: modelo `Empresa` e tabela física `EMPRESA`.
- `apps/dashboard/forms.py`: `EmpresaForm`.
- `apps/dashboard/views.py`: view `empresa_config`.
- `sql/validar_empresa.sql` e `sql/preparar_empresa_postgresql.sql`.

Não foi localizado template HTML específico de Empresa no ZIP original. A interface Vue foi construída a partir dos campos e regras efetivamente declarados no modelo e no formulário Django.

## Campos mapeados

| Campo Python | Coluna PostgreSQL | Tipo | Limite | Obrigatório no formulário |
|---|---|---|---:|---|
| `nome` | `NOME` | CharField | 40 | Sim |
| `endereco1` | `ENDERECO1` | CharField | 40 | Não |
| `endereco2` | `ENDERECO2` | CharField | 40 | Não |
| `endereco3` | `ENDERECO3` | CharField | 40 | Não |
| `endereco4` | `ENDERECO4` | CharField | 40 | Não |
| `bairro` | `BAIRRO` | CharField | 40 | Não |
| `cidade` | `CIDADE` | CharField | 40 | Não |
| `estado` | `ESTADO` | CharField | 40 | Não |
| `cep` | `CEP` | CharField | 40 | Não |
| `cnpj` | `CNPJ` | CharField | 40 | Não |
| `inscricao` | `INSCRICAO` | CharField | 40 | Não |

O modelo declara todos os campos de texto como `null=True, blank=True`; o `EmpresaForm` torna todos opcionais e define somente `nome` como obrigatório. O identificador `ID` é `BigAutoField` no Django.

## Regras preservadas

- O Django consulta `Empresa.objects.order_by('id').first()`.
- Se houver registro, o formulário atualiza esse primeiro registro.
- Se não houver registro, o formulário cria o primeiro.
- O cadastro é tratado como único pelo fluxo de aplicação; a view não cria um novo registro quando já existe um.
- O formulário não expõe o campo `id`.
- A consulta de quantidade é apresentada para identificar tabelas com mais de um registro.

A API `GET /api/empresa` devolve o primeiro registro, a quantidade e um indicador de múltiplos registros. A API `PUT /api/empresa` atualiza o primeiro registro ou cria o primeiro se a tabela estiver vazia. Um advisory lock transacional serializa gravações concorrentes desta configuração.

## Arquivos criados/alterados

Backend:
- `src/services/empresa.service.js`
- `src/controllers/empresa.controller.js`
- `src/routes/empresa.routes.js`
- `src/app.js`
- `prisma/schema.prisma` (`Empresa.id` corrigido para `BigInt`)

Frontend:
- `src/views/sistema/EmpresaView.vue`
- `src/router/index.js`
- `src/services/api.js`

## Segurança de dados

Nenhuma consulta de escrita foi executada no banco PostgreSQL durante a geração desta etapa. A API implementa gravação, mas só será executada quando o usuário iniciar o backend e salvar o formulário em ambiente conectado.

A preparação SQL `preparar_empresa_postgresql.sql` do projeto original não foi executada. O schema Prisma pressupõe que a coluna `EMPRESA.ID` exista e seja compatível com `BIGINT`, conforme a documentação SQL original; valide a estrutura real antes de conectar a aplicação.
