import { prisma } from '../config/prisma.js';

const MAX_TEXT = {
  nome: 40, origem: 40, destino: 40, hora_saida: 10, hora_chegada: 10,
  obs: 200, veiculo: 40, motorista: 40, forma: 30, roteiro: 500,
};

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseCodigo(value, label = 'Código da viagem') {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError(`${label} inválido.`);
  const number = Number(raw);
  if (!Number.isSafeInteger(number) || number < -2147483648 || number > 2147483647) throw httpError(`${label} fora do intervalo permitido.`);
  return number;
}

function text(value, field, max) {
  const result = value == null ? '' : String(value).trim();
  if (result.length > max) throw httpError(`O campo ${field} deve ter no máximo ${max} caracteres.`);
  return result || null;
}

function dateValue(value, field) {
  if (value == null || value === '') return null;
  const raw = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw httpError(`Informe uma data válida para ${field}.`);
  const parsed = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) throw httpError(`Informe uma data válida para ${field}.`);
  return parsed;
}

function decimalValue(value, field) {
  if (value == null || value === '') return null;
  const raw = String(value).trim().replace(',', '.');
  if (!/^-?\d{1,16}(\.\d{1,2})?$/.test(raw)) throw httpError(`Informe um valor monetário válido para ${field}, com até duas casas decimais.`);
  return raw;
}

function kilometerValue(value, field) {
  if (value == null || value === '') return null;
  const raw = String(value).trim();
  if (!/^\d+$/.test(raw)) throw httpError(`Informe um número inteiro válido para ${field}.`);
  const number = Number(raw);
  if (!Number.isSafeInteger(number) || number > 2147483647) {
    throw httpError(`O valor de ${field} está fora do intervalo permitido.`);
  }
  return number;
}

function toCents(value) {
  if (value == null || value === '') return 0n;
  const raw = String(value);
  const negative = raw.startsWith('-');
  const [whole, fraction = ''] = raw.replace(/^-/, '').split('.');
  const cents = BigInt(whole) * 100n + BigInt((fraction + '00').slice(0, 2));
  return negative ? -cents : cents;
}

function recifeToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function fromCents(cents) {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  return `${negative ? '-' : ''}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
}

function normalizePayload(body = {}, current = null) {
  const clienteCodigo = parseCodigo(body.clienteCodigo ?? body.cliente, 'Cliente');
  const data = dateValue(body.data, 'data do registro');
  const dataSaida = dateValue(body.data_saida, 'data da saída');
  const dataChegada = dateValue(body.data_chegada, 'data do retorno');
  if (dataSaida && dataChegada && dataChegada < dataSaida) {
    throw httpError('A data de retorno não pode ser anterior à data de saída.');
  }

  const valor = decimalValue(body.valor, 'valor total');
  const valorPago = decimalValue(body.valor_pago, 'valor pago');
  const totalCents = toCents(valor);
  const pagoCents = toCents(valorPago);
  const restante = fromCents(totalCents - pagoCents);
  const kmInicial = kilometerValue(body.km_inicial, 'quilometragem inicial');
  const kmFinal = kilometerValue(body.km_final, 'quilometragem final');
  if (kmInicial != null && kmFinal != null && kmFinal < kmInicial) {
    throw httpError('A quilometragem final não pode ser menor que a inicial.');
  }
  const kmTotal = kmInicial != null && kmFinal != null ? kmFinal - kmInicial : null;

  const veiculoCodigo = body.veiculo_codigo == null || body.veiculo_codigo === '' ? null : parseCodigo(body.veiculo_codigo, 'Veículo');
  const motoristaId = body.motorista_id == null || body.motorista_id === '' ? null : parseCodigo(body.motorista_id, 'Motorista');

  return {
    clienteCodigo,
    data,
    nome: text(body.nome, 'Responsável / referência', MAX_TEXT.nome),
    origem: text(body.origem, 'Origem', MAX_TEXT.origem),
    destino: text(body.destino, 'Destino', MAX_TEXT.destino),
    data_saida: dataSaida,
    data_chegada: dataChegada,
    hora_saida: text(body.hora_saida, 'Hora da saída', MAX_TEXT.hora_saida),
    hora_chegada: text(body.hora_chegada, 'Hora do retorno', MAX_TEXT.hora_chegada),
    obs: text(body.obs, 'Observações', MAX_TEXT.obs),
    veiculo: veiculoCodigo ? undefined : (current?.veiculo ?? null),
    motorista: motoristaId ? undefined : (current?.motorista ?? null),
    forma: text(body.forma, 'Forma de pagamento', MAX_TEXT.forma),
    valor,
    roteiro: text(body.roteiro, 'Roteiro da viagem', MAX_TEXT.roteiro),
    valor_pago: valorPago,
    valor_restante: restante,
    km_inicial: kmInicial,
    km_final: kmFinal,
    km_total: kmTotal,
    veiculoCodigo,
    motoristaId,
  };
}

function dateFilter(raw, label) {
  if (!raw) return null;
  return dateValue(raw, label);
}

const PAGE_SIZE = 10;

export async function getViagemReportOptions() {
  const [motoristas, veiculos] = await Promise.all([
    prisma.viagem.groupBy({ by: ['motorista'], where: { motorista: { not: null } } }),
    prisma.viagem.groupBy({ by: ['veiculo'], where: { veiculo: { not: null } } }),
  ]);
  const sortedValues = (rows, field) => rows
    .map((row) => row[field])
    .filter((value) => typeof value === 'string' && value.trim())
    .sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
  return { motoristas: sortedValues(motoristas, 'motorista'), veiculos: sortedValues(veiculos, 'veiculo') };
}

export async function getViagemReport(query = {}) {
  const inicio = dateValue(query.inicio, 'data inicial');
  const fim = dateValue(query.fim, 'data final');
  if (!inicio || !fim) throw httpError('Informe a data inicial e a data final.');
  if (fim < inicio) throw httpError('A data final não pode ser anterior à data inicial.');

  const motorista = String(query.motorista ?? '').trim();
  const veiculo = String(query.veiculo ?? '').trim();
  const currentPage = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const where = {
    data: { gte: inicio, lte: fim },
    ...(motorista && motorista.toLocaleLowerCase('pt-BR') !== 'todos' ? { motorista } : {}),
    ...(veiculo && veiculo.toLocaleLowerCase('pt-BR') !== 'todos' ? { veiculo } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.viagem.findMany({
      where,
      select: {
        codigo_viagem: true, data: true, data_saida: true, data_chegada: true,
        nome: true, veiculo: true, motorista: true, destino: true,
        valor: true, valor_pago: true, valor_restante: true,
      },
      orderBy: [{ data: 'asc' }, { codigo_viagem: 'asc' }],
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.viagem.count({ where }),
  ]);
  return {
    items, total, page: currentPage, pageSize: PAGE_SIZE,
    filtros: { motorista: motorista || 'Todos', veiculo: veiculo || 'Todos', inicio: query.inicio, fim: query.fim },
  };
}

export async function listViagens({ q = '', inicio = '', fim = '', clienteCodigo = '', page = 1 } = {}) {
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const search = String(q ?? '').trim();
  const start = dateFilter(inicio, 'data inicial');
  const end = dateFilter(fim, 'data final');
  if (start && end && end < start) throw httpError('A data final do filtro não pode ser anterior à data inicial.');

  const conditions = [];
  if (clienteCodigo !== '' && clienteCodigo != null) {
    conditions.push({ clienteCodigo: parseCodigo(clienteCodigo, 'Cliente') });
  }
  if (search) {
    const or = [
      { nome: { contains: search } },
      { origem: { contains: search } },
      { destino: { contains: search } },
      { motorista: { contains: search } },
      { veiculo: { contains: search } },
      { cliente: { nome: { contains: search } } },
    ];
    if (/^\d+$/.test(search)) {
      const numeric = Number(search);
      if (Number.isSafeInteger(numeric) && numeric <= 2147483647) {
        or.push({ codigo_viagem: numeric }, { clienteCodigo: numeric });
      }
    }
    conditions.push({ OR: or });
  }
  if (start || end) {
    conditions.push({ data_saida: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } });
  }
  const where = conditions.length ? { AND: conditions } : {};
  const [items, total] = await Promise.all([
    prisma.viagem.findMany({
      where,
      include: { cliente: { select: { codigo: true, nome: true } } },
      orderBy: [{ data_saida: 'desc' }, { codigo_viagem: 'desc' }],
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.viagem.count({ where }),
  ]);
  return { items, total, page: currentPage, pageSize: PAGE_SIZE };
}

export async function getViagem(codigo) {
  let parsed;
  try { parsed = parseCodigo(codigo); } catch { return null; }
  return prisma.viagem.findUnique({ where: { codigo_viagem: parsed }, include: { cliente: { select: { codigo: true, nome: true } } } });
}

export async function getViagemOptions() {
  const [clientes, veiculos, motoristas] = await Promise.all([
    prisma.cliente.findMany({ select: { codigo: true, nome: true }, orderBy: [{ nome: 'asc' }, { codigo: 'asc' }] }),
    prisma.veiculo.findMany({ select: { codigo: true, nome: true }, orderBy: [{ nome: 'asc' }, { codigo: 'asc' }] }),
    prisma.motorista.findMany({ select: { id: true, nome: true }, orderBy: [{ nome: 'asc' }, { id: 'asc' }] }),
  ]);
  return { clientes, veiculos, motoristas };
}

async function resolvePayload(tx, body, current = null) {
  const data = normalizePayload(body, current);
  const cliente = await tx.cliente.findUnique({ where: { codigo: data.clienteCodigo }, select: { codigo: true, nome: true } });
  if (!cliente) throw httpError('O cliente selecionado não foi encontrado.', 422);
  let veiculoNome = current?.veiculo ?? null;
  if (data.veiculoCodigo) {
    const veiculo = await tx.veiculo.findUnique({ where: { codigo: data.veiculoCodigo }, select: { nome: true } });
    if (!veiculo) throw httpError('O veículo selecionado não foi encontrado.', 422);
    veiculoNome = veiculo.nome ? veiculo.nome.slice(0, 40) : null;
  }
  let motoristaNome = current?.motorista ?? null;
  if (data.motoristaId) {
    const motorista = await tx.motorista.findUnique({ where: { id: data.motoristaId }, select: { nome: true } });
    if (!motorista) throw httpError('O motorista selecionado não foi encontrado.', 422);
    motoristaNome = motorista.nome ? motorista.nome.slice(0, 40) : null;
  }
  const nome = data.nome || (cliente.nome ? cliente.nome.slice(0, 40) : null);
  const { veiculoCodigo: _vehicle, motoristaId: _driver, ...persisted } = data;
  return { ...persisted, nome, veiculo: veiculoNome, motorista: motoristaNome };
}

export async function createViagem(body) {
  return prisma.$transaction(async (tx) => {
    const lockName = 'sntransportes.viagem.codigo';
    const lockResult = await tx.$queryRaw`SELECT GET_LOCK(${lockName}, 10) AS acquired`;
    if (Number(lockResult[0]?.acquired) !== 1) {
      throw httpError('Não foi possível reservar um código para a viagem. Tente novamente.', 409);
    }

    try {
      const payload = await resolvePayload(tx, body);
      payload.data = dateValue(recifeToday(), 'data do registro');
      const aggregate = await tx.viagem.aggregate({ _max: { codigo_viagem: true } });
      const codigo_viagem = (aggregate._max.codigo_viagem ?? 0) + 1;
      if (codigo_viagem > 2147483647) throw httpError('Não há mais códigos disponíveis para viagens.', 409);
      return await tx.viagem.create({ data: { codigo_viagem, ...payload }, include: { cliente: { select: { codigo: true, nome: true } } } });
    } finally {
      await tx.$queryRaw`SELECT RELEASE_LOCK(${lockName}) AS released`;
    }
  });
}

export async function updateViagem(codigo, body) {
  let parsed;
  try { parsed = parseCodigo(codigo); } catch { return null; }
  return prisma.$transaction(async (tx) => {
    const current = await tx.viagem.findUnique({ where: { codigo_viagem: parsed } });
    if (!current) return null;
    const payload = await resolvePayload(tx, body, current);
    return tx.viagem.update({ where: { codigo_viagem: parsed }, data: payload, include: { cliente: { select: { codigo: true, nome: true } } } });
  });
}

export async function deleteViagem(codigo) {
  let parsed;
  try { parsed = parseCodigo(codigo); } catch { return null; }
  const current = await prisma.viagem.findUnique({ where: { codigo_viagem: parsed } });
  if (!current) return null;
  return prisma.viagem.delete({ where: { codigo_viagem: parsed } });
}
