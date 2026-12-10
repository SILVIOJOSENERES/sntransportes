import { prisma } from '../config/prisma.js';

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseId(value, label = 'Identificador') {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError(`${label} inválido.`);
  const number = BigInt(raw);
  if (number < 1n || number > 9223372036854775807n) throw httpError(`${label} fora do intervalo permitido.`);
  return number;
}

function serializeAbastecimento(item) {
  if (!item) return item;
  return { ...item, id: item.id.toString() };
}

function parseVehicleCode(value) {
  const raw = String(value ?? '').trim();
  if (!/^-?\d+$/.test(raw)) throw httpError('Veículo inválido.');
  const number = Number(raw);
  if (!Number.isSafeInteger(number) || number < -2147483648 || number > 2147483647) throw httpError('Código do veículo fora do intervalo permitido.');
  return number;
}

function parseOptionalInteger(value, field) {
  if (value == null || value === '') return null;
  const raw = String(value).trim();
  if (!/^-?\d+$/.test(raw)) throw httpError(`Informe um número inteiro válido para ${field}.`);
  const number = Number(raw);
  if (!Number.isSafeInteger(number) || number < -2147483648 || number > 2147483647) throw httpError(`O campo ${field} está fora do intervalo permitido.`);
  return number;
}

function parseDecimal(value, field, required = false) {
  if (value == null || value === '') {
    if (required) throw httpError(`O campo ${field} é obrigatório.`, 422);
    return null;
  }
  const raw = String(value).trim().replace(',', '.');
  if (!/^-?\d{1,16}(?:\.\d{1,2})?$/.test(raw)) {
    throw httpError(`Informe um valor válido para ${field}, com até 16 dígitos inteiros e duas casas decimais.`);
  }
  return raw;
}

function parseDate(value, field, required = false) {
  if (value == null || value === '') {
    if (required) throw httpError(`O campo ${field} é obrigatório.`, 422);
    return null;
  }
  const raw = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw httpError(`Informe uma data válida para ${field}.`);
  const parsed = new Date(`${raw}T12:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) throw httpError(`Informe uma data válida para ${field}.`);
  return parsed;
}

function parseText(value, field, max) {
  const result = value == null ? '' : String(value).trim();
  if (result.length > max) throw httpError(`O campo ${field} deve ter no máximo ${max} caracteres.`);
  return result || null;
}

function decimalToCents(value) {
  if (value == null || value === '') return 0n;
  const raw = String(value);
  const negative = raw.startsWith('-');
  const [whole, fraction = ''] = raw.replace(/^-/, '').split('.');
  const cents = BigInt(whole) * 100n + BigInt((fraction + '00').slice(0, 2));
  return negative ? -cents : cents;
}

function centsToDecimal(cents) {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  return `${negative ? '-' : ''}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
}

// Equivale ao Decimal.quantize(Decimal('0.01')) utilizado no formulário Django.
function calculatePricePerLiter(total, liters) {
  if (total == null || liters == null) return null;
  const litersHundredths = decimalToCents(liters);
  if (litersHundredths <= 0n) return null;
  const numerator = decimalToCents(total) * 100n;
  const quotient = numerator / litersHundredths;
  const remainder = numerator % litersHundredths;
  const twiceRemainder = (remainder < 0n ? -remainder : remainder) * 2n;
  const shouldRound = twiceRemainder > litersHundredths
    || (twiceRemainder === litersHundredths && (quotient < 0n ? -quotient : quotient) % 2n === 1n);
  const rounded = shouldRound ? quotient + (numerator < 0n ? -1n : 1n) : quotient;
  return centsToDecimal(rounded);
}

function todayInRecife() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

function buildWhere({ q = '', veiculo = '', inicio = '', fim = '' } = {}) {
  const conditions = [];
  const search = String(q ?? '').trim();
  const vehicleCode = String(veiculo ?? '').trim();
  const start = parseDate(inicio, 'data inicial');
  const end = parseDate(fim, 'data final');
  if (start && end && end < start) throw httpError('A data final do filtro não pode ser anterior à data inicial.');
  if (vehicleCode) conditions.push({ codigoveiculo: parseVehicleCode(vehicleCode) });
  if (start || end) conditions.push({ data: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } });
  if (search) {
    conditions.push({ OR: [
      { nomeveiculo: { contains: search, mode: 'insensitive' } },
      { fornecedor: { contains: search, mode: 'insensitive' } },
      { motorista: { contains: search, mode: 'insensitive' } },
    ] });
  }
  return conditions.length ? { AND: conditions } : {};
}

export async function listAbastecimentos(filters = {}) {
  const where = buildWhere(filters);
  const [items, total, summary, veiculos] = await Promise.all([
    prisma.abastecimento.findMany({ where, orderBy: [{ data: 'desc' }, { id: 'desc' }], take: 300 }),
    prisma.abastecimento.count({ where }),
    prisma.abastecimento.aggregate({ where, _count: { id: true }, _sum: { qtdlitro: true, valortotal: true, kmpercorrido: true } }),
    prisma.veiculo.findMany({ select: { codigo: true, nome: true }, orderBy: [{ nome: 'asc' }, { codigo: 'asc' }] }),
  ]);
  return {
    items: items.map(serializeAbastecimento),
    total,
    pageSize: 300,
    summary: {
      quantidade: summary._count.id ?? 0,
      litros: summary._sum.qtdlitro?.toString() ?? '0.00',
      custo: summary._sum.valortotal?.toString() ?? '0.00',
      km: summary._sum.kmpercorrido ?? 0,
    },
    veiculos,
  };
}

export async function getAbastecimento(id) {
  let parsed;
  try { parsed = parseId(id, 'Abastecimento'); } catch { return null; }
  return serializeAbastecimento(await prisma.abastecimento.findUnique({ where: { id: parsed } }));
}

export async function getAbastecimentoOptions(veiculoCodigo = '') {
  const veiculos = await prisma.veiculo.findMany({ select: { codigo: true, nome: true }, orderBy: [{ nome: 'asc' }, { codigo: 'asc' }] });
  let suggestedKm = null;
  if (veiculoCodigo !== '') {
    const codigo = parseVehicleCode(veiculoCodigo);
    const vehicle = veiculos.find((item) => item.codigo === codigo);
    if (!vehicle) throw httpError('O veículo selecionado não foi encontrado.', 404);
    const latest = await prisma.abastecimento.aggregate({ where: { codigoveiculo: codigo }, _max: { kmfinal: true } });
    suggestedKm = latest._max.kmfinal ?? 0;
  }
  return { veiculos, suggestedKm };
}

function normalizePayload(body = {}) {
  const data = parseDate(body.data, 'data', true);
  const codigoveiculo = parseVehicleCode(body.codigoveiculo ?? body.veiculo);
  const kminicial = parseOptionalInteger(body.kminicial, 'quilometragem anterior');
  const kmfinal = parseOptionalInteger(body.kmfinal, 'quilometragem atual');
  if (kmfinal == null) throw httpError('O campo quilometragem atual é obrigatório.', 422);
  const qtdlitro = parseDecimal(body.qtdlitro, 'quantidade de litros', true);
  const valortotal = parseDecimal(body.valortotal, 'valor total', true);
  return {
    data,
    codigoveiculo,
    kminicial,
    kmfinal,
    qtdlitro,
    valortotal,
    fornecedor: parseText(body.fornecedor, 'fornecedor', 40),
    motorista: parseText(body.motorista, 'motorista', 20),
  };
}

async function resolveVehicle(tx, codigo) {
  const vehicle = await tx.veiculo.findUnique({ where: { codigo }, select: { codigo: true, nome: true } });
  if (!vehicle) throw httpError('O veículo selecionado não foi encontrado.', 422);
  return vehicle;
}

export async function createAbastecimento(body) {
  const payload = normalizePayload(body);
  return prisma.$transaction(async (tx) => {
    const vehicle = await resolveVehicle(tx, payload.codigoveiculo);
    // A regra do Django/SnTransEscolar usa o maior KMFINAL já lançado para o veículo quando KMINICIAL não foi informado.
    if (payload.kminicial == null) {
      const latest = await tx.abastecimento.aggregate({ where: { codigoveiculo: payload.codigoveiculo }, _max: { kmfinal: true } });
      payload.kminicial = latest._max.kmfinal ?? 0;
    }
    const kmpercorrido = payload.kmfinal != null && payload.kminicial != null ? payload.kmfinal - payload.kminicial : null;
    const valorlitro = calculatePricePerLiter(payload.valortotal, payload.qtdlitro);
    const created = await tx.abastecimento.create({
      data: {
        data: payload.data,
        codigoveiculo: vehicle.codigo,
        nomeveiculo: vehicle.nome,
        kminicial: payload.kminicial,
        kmfinal: payload.kmfinal,
        kmpercorrido,
        qtdlitro: payload.qtdlitro,
        valortotal: payload.valortotal,
        valorlitro,
        fornecedor: payload.fornecedor,
        motorista: payload.motorista,
      },
    });
    return serializeAbastecimento(created);
  });
}

export async function updateAbastecimento(id, body) {
  let parsed;
  try { parsed = parseId(id, 'Abastecimento'); } catch { return null; }
  const payload = normalizePayload(body);
  return prisma.$transaction(async (tx) => {
    const current = await tx.abastecimento.findUnique({ where: { id: parsed } });
    if (!current) return null;
    const vehicle = await resolveVehicle(tx, payload.codigoveiculo);
    const kmpercorrido = payload.kmfinal != null && payload.kminicial != null ? payload.kmfinal - payload.kminicial : null;
    const valorlitro = calculatePricePerLiter(payload.valortotal, payload.qtdlitro);
    const updated = await tx.abastecimento.update({
      where: { id: parsed },
      data: {
        data: payload.data,
        codigoveiculo: vehicle.codigo,
        nomeveiculo: vehicle.nome,
        kminicial: payload.kminicial,
        kmfinal: payload.kmfinal,
        kmpercorrido,
        qtdlitro: payload.qtdlitro,
        valortotal: payload.valortotal,
        valorlitro,
        fornecedor: payload.fornecedor,
        motorista: payload.motorista,
      },
    });
    return serializeAbastecimento(updated);
  });
}

export async function deleteAbastecimento(id) {
  let parsed;
  try { parsed = parseId(id, 'Abastecimento'); } catch { return null; }
  const current = await prisma.abastecimento.findUnique({ where: { id: parsed } });
  if (!current) return null;
  return prisma.abastecimento.delete({ where: { id: parsed } });
}

export function defaultAbastecimentoDate() {
  return todayInRecife();
}
