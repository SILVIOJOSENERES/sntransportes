import { prisma } from '../config/prisma.js';

const TIPOS = new Set(['EN', 'SA', 'AP', 'AN']);
const TIPO_LABEL = { EN: 'Entrada', SA: 'Saída', AP: 'Ajuste positivo', AN: 'Ajuste negativo' };

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseInteger(value, field) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError(`Informe um código válido para ${field}.`);
  const number = Number(raw);
  if (!Number.isSafeInteger(number) || number < 1 || number > 2147483647) throw httpError(`O código de ${field} está fora do intervalo permitido.`);
  return number;
}

function parseDecimal(value, field, scale, { required = false, min = '0' } = {}) {
  const raw = String(value ?? '').trim().replace(',', '.');
  if (!raw) {
    if (required) throw httpError(`Informe ${field}.`, 422);
    return '0';
  }
  const expression = new RegExp(`^\\d{1,${18 - scale}}(?:\\.\\d{1,${scale}})?$`);
  if (!expression.test(raw)) throw httpError(`Informe ${field} com até ${scale} casas decimais.`);
  if (Number(raw) < Number(min)) throw httpError(`${field[0].toUpperCase()}${field.slice(1)} não pode ser negativo.`);
  return raw;
}

function parseDate(value, field, required = false) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    if (required) throw httpError(`Informe ${field}.`, 422);
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw httpError(`Informe uma data válida para ${field}.`);
  const date = new Date(`${raw}T12:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) throw httpError(`Informe uma data válida para ${field}.`);
  return date;
}

function parseText(value, field, max) {
  const text = String(value ?? '').trim();
  if (text.length > max) throw httpError(`O campo ${field} deve ter no máximo ${max} caracteres.`);
  return text || null;
}

function decimalToMilli(value) {
  const [whole, fraction = ''] = String(value ?? '0').split('.');
  return BigInt(whole || '0') * 1000n + BigInt((fraction + '000').slice(0, 3));
}

function milliToString(value) {
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  const whole = absolute / 1000n;
  const fraction = String(absolute % 1000n).padStart(3, '0');
  return `${negative ? '-' : ''}${whole}.${fraction}`;
}

function serializeMovement(item) {
  return { ...item, id: String(item.id), tipo_label: TIPO_LABEL[item.tipo] ?? item.tipo };
}

function productFilter(search = '') {
  const term = String(search ?? '').trim();
  const and = [{ OR: [{ tipo: 'P' }, { tipo: null }, { tipo: '' }] }];
  if (term) {
    const or = [
      { nome: { contains: term, mode: 'insensitive' } },
      { referencia: { contains: term, mode: 'insensitive' } },
      { fornecedor: { contains: term, mode: 'insensitive' } },
    ];
    if (/^\d+$/.test(term) && Number(term) <= 2147483647) or.push({ codigo: Number(term) });
    and.push({ OR: or });
  }
  return { AND: and };
}

function movementFilter({ q = '', tipo = '' } = {}) {
  const and = [];
  const term = String(q ?? '').trim();
  const movementType = String(tipo ?? '').trim().toUpperCase();
  if (term) {
    const or = [
      { produto_nome: { contains: term, mode: 'insensitive' } },
      { referencia: { contains: term, mode: 'insensitive' } },
      { fornecedor: { contains: term, mode: 'insensitive' } },
      { documento: { contains: term, mode: 'insensitive' } },
    ];
    if (/^\d+$/.test(term) && Number(term) <= 2147483647) or.push({ produto_codigo: Number(term) });
    and.push({ OR: or });
  }
  if (TIPOS.has(movementType)) and.push({ tipo: movementType });
  return and.length ? { AND: and } : {};
}

async function getSaldo(tx, produtoCodigo) {
  const rows = await tx.$queryRaw`
    SELECT COALESCE(SUM(
      CASE WHEN "TIPO" IN ('EN', 'AP') THEN "QUANTIDADE"
           WHEN "TIPO" IN ('SA', 'AN') THEN -"QUANTIDADE"
           ELSE 0 END
    ), 0)::text AS saldo
    FROM "ESTOQUE_MOVIMENTO"
    WHERE "PRODUTOCODIGO" = ${produtoCodigo}
  `;
  return rows[0]?.saldo ?? '0.000';
}

export async function getEstoqueDashboard(q = '') {
  const [products, configs, grouped, recent] = await Promise.all([
    prisma.produto.findMany({ where: productFilter(q), orderBy: { nome: 'asc' }, take: 500 }),
    prisma.estoqueConfig.findMany(),
    prisma.estoqueMovimento.groupBy({ by: ['produto_codigo', 'tipo'], _sum: { quantidade: true } }),
    prisma.estoqueMovimento.findMany({ orderBy: [{ data: 'desc' }, { id: 'desc' }], take: 12 }),
  ]);
  const configByProduct = new Map(configs.map((item) => [item.produto_codigo, item]));
  const saldoByProduct = new Map();
  for (const row of grouped) {
    const previous = saldoByProduct.get(row.produto_codigo) ?? 0n;
    const quantity = decimalToMilli(row._sum.quantidade?.toString() ?? '0');
    const sign = ['EN', 'AP'].includes(row.tipo) ? 1n : -1n;
    saldoByProduct.set(row.produto_codigo, previous + sign * quantity);
  }
  const linhas = products.map((produto) => {
    const config = configByProduct.get(produto.codigo);
    const saldoMilli = saldoByProduct.get(produto.codigo) ?? 0n;
    const saldo = milliToString(saldoMilli);
    const minimo = config?.estoque_minimo?.toString() ?? '0.000';
    const ativo = config?.ativo ?? true;
    const baixo = Boolean(config && ativo && saldoMilli <= decimalToMilli(minimo));
    return {
      produto: { codigo: produto.codigo, nome: produto.nome, referencia: produto.referencia, fornecedor: produto.fornecedor },
      saldo, minimo, localizacao: config?.localizacao ?? '', ativo, baixo,
      situacao: baixo ? 'Estoque baixo' : (!ativo ? 'Inativo' : 'Regular'),
    };
  });
  return {
    linhas,
    movimentos: recent.map(serializeMovement),
    total_produtos: linhas.length,
    total_baixo: linhas.filter((item) => item.baixo).length,
    pageSize: 500,
  };
}

export async function listEstoqueMovimentos(filters = {}) {
  const where = movementFilter(filters);
  const [items, total] = await Promise.all([
    prisma.estoqueMovimento.findMany({ where, orderBy: [{ data: 'desc' }, { id: 'desc' }], take: 500 }),
    prisma.estoqueMovimento.count({ where }),
  ]);
  return { items: items.map(serializeMovement), total, pageSize: 500 };
}

export async function getEstoqueOptions() {
  return prisma.produto.findMany({
    where: { OR: [{ tipo: 'P' }, { tipo: null }, { tipo: '' }] },
    orderBy: { nome: 'asc' },
    select: { codigo: true, nome: true, referencia: true, fornecedor: true, valor: true },
  }).then((items) => items.map((item) => ({ ...item, valor: item.valor?.toString() ?? '0.00' })));
}

export function defaultEstoqueMovementDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export async function createEstoqueMovimento(body = {}) {
  const produtoCodigo = parseInteger(body.produto_codigo, 'produto');
  const tipo = String(body.tipo ?? '').trim().toUpperCase();
  if (!TIPOS.has(tipo)) throw httpError('Selecione um tipo de movimentação válido.', 422);
  const data = parseDate(body.data, 'data', true);
  const quantidade = parseDecimal(body.quantidade, 'a quantidade', 3, { required: true });
  if (Number(quantidade) <= 0) throw httpError('A quantidade deve ser maior que zero.', 422);
  const valorUnitario = parseDecimal(body.valor_unitario, 'o valor unitário', 2);
  const documento = parseText(body.documento, 'documento', 40);
  const fornecedor = parseText(body.fornecedor, 'fornecedor', 80);
  const observacao = parseText(body.observacao, 'observação', 500);

  return prisma.$transaction(async (tx) => {
    // Bloqueia a linha legada do produto para serializar lançamentos concorrentes do mesmo item.
    const locked = await tx.$queryRaw`SELECT "CODIGO" FROM "PRODUTO" WHERE "CODIGO" = ${produtoCodigo} FOR UPDATE`;
    if (!locked.length) throw httpError('O produto selecionado não foi encontrado.', 422);
    const produto = await tx.produto.findFirst({
      where: { AND: [{ codigo: produtoCodigo }, { OR: [{ tipo: 'P' }, { tipo: null }, { tipo: '' }] }] },
      select: { codigo: true, nome: true, referencia: true },
    });
    if (!produto) throw httpError('O cadastro selecionado não está classificado como produto.', 422);
    const saldo = await getSaldo(tx, produtoCodigo);
    if (['SA', 'AN'].includes(tipo) && decimalToMilli(quantidade) > decimalToMilli(saldo)) {
      throw httpError(`Saldo insuficiente. Saldo atual: ${saldo}.`, 422);
    }
    const created = await tx.estoqueMovimento.create({
      data: {
        produto_codigo: produto.codigo,
        produto_nome: produto.nome,
        referencia: produto.referencia || null,
        tipo, data, quantidade, valor_unitario: valorUnitario,
        documento, fornecedor, observacao,
      },
    });
    return serializeMovement(created);
  });
}

export async function getEstoqueConfig(codigo) {
  const produtoCodigo = parseInteger(codigo, 'produto');
  const produto = await prisma.produto.findFirst({
    where: { AND: [{ codigo: produtoCodigo }, { OR: [{ tipo: 'P' }, { tipo: null }, { tipo: '' }] }] },
    select: { codigo: true, nome: true, referencia: true },
  });
  if (!produto) return null;
  const config = await prisma.estoqueConfig.findUnique({ where: { produto_codigo: produtoCodigo } });
  // GET é somente leitura: os valores abaixo são os padrões usados pelo Django em um primeiro acesso.
  return { produto, config: config ?? { produto_codigo: produtoCodigo, estoque_minimo: '0.000', localizacao: '', ativo: true } };
}

export async function saveEstoqueConfig(codigo, body = {}) {
  const produtoCodigo = parseInteger(codigo, 'produto');
  const minimum = parseDecimal(body.estoque_minimo, 'o estoque mínimo', 3);
  const localizacao = parseText(body.localizacao, 'localização', 80);
  const ativo = body.ativo === true || body.ativo === 'true' || body.ativo === 'on';
  const product = await prisma.produto.findFirst({
    where: { AND: [{ codigo: produtoCodigo }, { OR: [{ tipo: 'P' }, { tipo: null }, { tipo: '' }] }] },
    select: { codigo: true },
  });
  if (!product) throw httpError('Produto não encontrado.', 404);
  return prisma.estoqueConfig.upsert({
    where: { produto_codigo: produtoCodigo },
    create: { produto_codigo: produtoCodigo, estoque_minimo: minimum, localizacao, ativo },
    update: { estoque_minimo: minimum, localizacao, ativo },
  });
}
