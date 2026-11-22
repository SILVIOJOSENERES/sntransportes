import { prisma } from '../config/prisma.js';

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseId(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError('Identificador do serviço inválido.');
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id < 1) throw httpError('Identificador do serviço fora do intervalo permitido.');
  return id;
}

function parseInteger(value, field) {
  if (value == null || value === '') return null;
  const raw = String(value).trim();
  if (!/^-?\d+$/.test(raw)) throw httpError(`Informe um número inteiro válido para ${field}.`);
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < -2147483648 || parsed > 2147483647) {
    throw httpError(`O campo ${field} está fora do intervalo permitido.`);
  }
  return parsed;
}

function parseDecimal(value, field) {
  if (value == null || value === '') return null;
  const raw = String(value).trim().replace(',', '.');
  if (!/^-?\d{1,16}(?:\.\d{1,2})?$/.test(raw)) {
    throw httpError(`Informe um valor válido para ${field}, com até duas casas decimais.`);
  }
  return raw;
}

function parseDate(value, field) {
  if (value == null || value === '') return null;
  const raw = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw httpError(`Informe uma data válida para ${field}.`);
  const parsed = new Date(`${raw}T12:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    throw httpError(`Informe uma data válida para ${field}.`);
  }
  return parsed;
}

function parseText(value, field, max) {
  const text = value == null ? '' : String(value).trim();
  if (text.length > max) throw httpError(`O campo ${field} deve ter no máximo ${max} caracteres.`);
  return text || null;
}

function parseVehicleCode(value) {
  const code = parseInteger(value, 'veículo');
  if (code == null) throw httpError('Selecione o veículo.', 422);
  return code;
}

function buildWhere({ q = '', veiculo = '', situacao = '', inicio = '', fim = '' } = {}) {
  const conditions = [{ tipo: 'S' }];
  const search = String(q ?? '').trim();
  const vehicle = String(veiculo ?? '').trim();
  const status = String(situacao ?? '').trim().toUpperCase();
  const start = parseDate(inicio, 'data inicial');
  const end = parseDate(fim, 'data final');
  if (start && end && end < start) throw httpError('A data final não pode ser anterior à data inicial.');
  if (vehicle) conditions.push({ codigoveiculo: parseVehicleCode(vehicle) });
  if (status === 'S' || status === 'N') conditions.push({ concluido: status });
  if (start || end) conditions.push({ datadoservico: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } });
  if (search) {
    conditions.push({ OR: [
      { nomeveiculo: { contains: search, mode: 'insensitive' } },
      { localdoservico: { contains: search, mode: 'insensitive' } },
      { fornecedor: { contains: search, mode: 'insensitive' } },
      { mecanicos: { contains: search, mode: 'insensitive' } },
      { pecas: { contains: search, mode: 'insensitive' } },
      { obs: { contains: search, mode: 'insensitive' } },
    ] });
  }
  return { AND: conditions };
}

function normalizePayload(body = {}, { creating = false } = {}) {
  const codigoveiculo = parseVehicleCode(body.codigoveiculo ?? body.veiculo);
  const concluido = String(body.concluido ?? (creating ? 'N' : '')).trim().toUpperCase();
  if (concluido && !['S', 'N'].includes(concluido)) throw httpError('Selecione uma situação válida.');
  return {
    codigoveiculo,
    datadoservico: parseDate(body.datadoservico, 'data do serviço'),
    proximoservico: parseDate(body.proximoservico, 'data do próximo serviço'),
    kmdoservico: parseInteger(body.kmdoservico, 'quilometragem do serviço'),
    kmproximoservico: parseInteger(body.kmproximoservico, 'quilometragem do próximo serviço'),
    localdoservico: parseText(body.localdoservico, 'local do serviço', 40),
    localdacompra: parseText(body.localdacompra, 'local da compra', 40),
    fornecedor: parseText(body.fornecedor, 'fornecedor', 40),
    referencia: parseText(body.referencia, 'referência', 20),
    mecanicos: parseText(body.mecanicos, 'mecânicos', 100),
    maodeobra: parseDecimal(body.maodeobra, 'mão de obra'),
    valorpecas: parseDecimal(body.valorpecas, 'valor das peças'),
    valor: parseDecimal(body.valor, 'valor total'),
    pecas: parseText(body.pecas, 'peças utilizadas', 1000),
    obs: parseText(body.obs, 'observações', 500),
    concluido: concluido || null,
    qtdcomprada: parseDecimal(body.qtdcomprada, 'quantidade comprada'),
    qtdutilizada: parseDecimal(body.qtdutilizada, 'quantidade utilizada'),
  };
}

async function resolveVehicle(tx, codigo) {
  const vehicle = await tx.veiculo.findUnique({ where: { codigo }, select: { codigo: true, nome: true } });
  if (!vehicle) throw httpError('O veículo selecionado não foi encontrado.', 422);
  return vehicle;
}

async function applyOptionalProduct(tx, payload, productCode) {
  const raw = String(productCode ?? '').trim();
  if (!raw) return payload;
  const codigo = parseInteger(raw, 'produto');
  if (codigo == null) return payload;
  const product = await tx.produto.findFirst({
    where: { codigo, OR: [{ tipo: 'P' }, { tipo: ' ' }, { tipo: null }] },
    select: { codigo: true, nome: true, referencia: true, valor: true },
  });
  if (!product) throw httpError('O produto selecionado não foi encontrado ou não está classificado como produto.', 422);
  const price = product.valor == null ? '0.00' : product.valor.toString();
  const [whole, fraction = ''] = price.split('.');
  const formattedPrice = `${whole}.${(fraction + '00').slice(0, 2)}`;
  const snippet = `   ${(product.nome || '').trim()} REF-${(product.referencia || '').trim()} - R$ ${formattedPrice}`;
  payload.pecas = `${(payload.pecas || '').trim()}${snippet}`.slice(0, 1000) || null;
  payload.codigoproduto = product.codigo;
  payload.nomeproduto = product.nome;
  return payload;
}

export async function listServicos(filters = {}) {
  const where = buildWhere(filters);
  const [items, total, aggregate, veiculos] = await Promise.all([
    prisma.servico.findMany({ where, orderBy: [{ datadoservico: 'desc' }, { id: 'desc' }], take: 300 }),
    prisma.servico.count({ where }),
    prisma.servico.aggregate({ where, _count: { id: true }, _sum: { maodeobra: true, valorpecas: true, valor: true } }),
    prisma.veiculo.findMany({ orderBy: { nome: 'asc' }, select: { codigo: true, nome: true } }),
  ]);
  return {
    items, total,
    summary: {
      quantidade: aggregate._count.id,
      mao_obra: aggregate._sum.maodeobra?.toString() ?? '0.00',
      pecas: aggregate._sum.valorpecas?.toString() ?? '0.00',
      total: aggregate._sum.valor?.toString() ?? '0.00',
    },
    veiculos,
    pageSize: 300,
  };
}

export function defaultServicoDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

export async function getServicoOptions() {
  const [veiculos, produtos] = await Promise.all([
    prisma.veiculo.findMany({ orderBy: { nome: 'asc' }, select: { codigo: true, nome: true } }),
    prisma.produto.findMany({
      where: { OR: [{ tipo: 'P' }, { tipo: ' ' }, { tipo: null }] },
      orderBy: { nome: 'asc' },
      select: { codigo: true, nome: true, referencia: true, valor: true },
    }),
  ]);
  return { veiculos, produtos };
}

export async function getServico(id) {
  let parsed;
  try { parsed = parseId(id); } catch { return null; }
  return prisma.servico.findFirst({ where: { id: parsed, tipo: 'S' } });
}

export async function createServico(body) {
  const payload = normalizePayload(body, { creating: true });
  return prisma.$transaction(async (tx) => {
    const vehicle = await resolveVehicle(tx, payload.codigoveiculo);
    await applyOptionalProduct(tx, payload, body.produto);
    return tx.servico.create({
      data: {
        ...payload,
        codigoveiculo: vehicle.codigo,
        nomeveiculo: vehicle.nome,
        tipo: 'S',
        concluido: payload.concluido || 'N',
      },
    });
  });
}

export async function updateServico(id, body) {
  let parsed;
  try { parsed = parseId(id); } catch { return null; }
  const payload = normalizePayload(body);
  return prisma.$transaction(async (tx) => {
    const current = await tx.servico.findFirst({ where: { id: parsed, tipo: 'S' } });
    if (!current) return null;
    const vehicle = await resolveVehicle(tx, payload.codigoveiculo);
    await applyOptionalProduct(tx, payload, body.produto);
    return tx.servico.update({
      where: { id: parsed },
      data: {
        ...payload,
        codigoveiculo: vehicle.codigo,
        nomeveiculo: vehicle.nome,
        tipo: 'S',
      },
    });
  });
}

export async function deleteServico(id) {
  let parsed;
  try { parsed = parseId(id); } catch { return null; }
  const current = await prisma.servico.findFirst({ where: { id: parsed, tipo: 'S' } });
  if (!current) return null;
  return prisma.servico.delete({ where: { id: parsed } });
}
