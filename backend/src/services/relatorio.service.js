import { prisma } from '../config/prisma.js';

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseDateFilter(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return { value: null, text: '' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return { value: null, text: '' };
  const date = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) return { value: null, text: '' };
  return { value: date, text: raw };
}

function parseVehicle(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) return { value: null, text: '' };
  const number = Number(raw);
  if (!Number.isSafeInteger(number) || number > 2147483647) return { value: null, text: '' };
  return { value: number, text: raw };
}

function decimalString(value) {
  if (value == null) return '0';
  return typeof value === 'object' && typeof value.toString === 'function' ? value.toString() : String(value);
}

function toCents(value) {
  const raw = decimalString(value).trim();
  const negative = raw.startsWith('-');
  const [whole = '0', fraction = ''] = raw.replace(/^-/, '').split('.');
  const cents = BigInt(whole || '0') * 100n + BigInt((fraction + '00').slice(0, 2));
  return negative ? -cents : cents;
}

function centsString(value) {
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  return `${negative ? '-' : ''}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
}

function addMoney(a, b) {
  return centsString(toCents(a) + toCents(b));
}

function numberString(value, places = 2) {
  return Number(value ?? 0).toFixed(places);
}

function decimalToMilli(value) {
  const raw = decimalString(value).trim();
  const negative = raw.startsWith('-');
  const [whole = '0', fraction = ''] = raw.replace(/^-/, '').split('.');
  const milli = BigInt(whole || '0') * 1000n + BigInt((fraction + '000').slice(0, 3));
  return negative ? -milli : milli;
}

function milliString(value) {
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  return `${negative ? '-' : ''}${absolute / 1000n}.${String(absolute % 1000n).padStart(3, '0')}`;
}

function buildPeriod(query = {}) {
  let inicio = parseDateFilter(query.inicio);
  let fim = parseDateFilter(query.fim);
  if (inicio.value && fim.value && inicio.value > fim.value) {
    [inicio, fim] = [fim, inicio];
  }
  const vehicle = parseVehicle(query.veiculo);
  const dateRange = {};
  if (inicio.value) dateRange.gte = inicio.value;
  if (fim.value) dateRange.lte = fim.value;
  const hasDateRange = Object.keys(dateRange).length > 0;
  const abastecimentoWhere = {
    ...(hasDateRange ? { data: dateRange } : {}),
    ...(vehicle.value != null ? { codigoveiculo: vehicle.value } : {}),
  };
  const servicoWhere = {
    tipo: 'S',
    ...(hasDateRange ? { datadoservico: dateRange } : {}),
    ...(vehicle.value != null ? { codigoveiculo: vehicle.value } : {}),
  };
  return {
    inicio: inicio.text,
    fim: fim.text,
    veiculo_id: vehicle.text,
    abastecimentoWhere,
    servicoWhere,
  };
}

function vehicleKey(code) {
  return code == null ? '__NULL__' : String(code);
}

async function getStockBelowMinimum() {
  const [products, configs, movementGroups] = await Promise.all([
    prisma.produto.findMany({
      where: { OR: [{ tipo: 'P' }, { tipo: null }, { tipo: '' }] },
      orderBy: { nome: 'asc' },
    }),
    prisma.estoqueConfig.findMany(),
    prisma.estoqueMovimento.groupBy({
      by: ['produto_codigo', 'tipo'],
      _sum: { quantidade: true },
    }),
  ]);

  const configByProductId = new Map(configs.map((config) => [config.produto_codigo, config]));
  const balanceByCode = new Map();
  for (const group of movementGroups) {
    const current = balanceByCode.get(group.produto_codigo) ?? 0n;
    const quantity = decimalToMilli(group._sum.quantidade ?? 0);
    const signed = ['EN', 'AP'].includes(group.tipo) ? quantity : (['SA', 'AN'].includes(group.tipo) ? -quantity : 0n);
    balanceByCode.set(group.produto_codigo, current + signed);
  }

  const below = [];
  for (const product of products) {
    const config = configByProductId.get(product.id);
    if (!config || !config.ativo) continue;
    const balance = balanceByCode.get(product.id) ?? 0n;
    const minimum = decimalToMilli(config.estoque_minimo ?? 0);
    if (balance <= minimum) {
      below.push({
        produto: { codigo: product.codigo, nome: product.nome },
        saldo: milliString(balance),
        minimo: decimalString(config.estoque_minimo),
      });
    }
  }
  return { items: below.slice(0, 100), total: below.length };
}

export async function getRelatorioOperacional(query = {}) {
  const period = buildPeriod(query);
  const [fuel, maintenance, fuelByVehicle, servicesByVehicle, vehicles, stock] = await Promise.all([
    prisma.abastecimento.aggregate({
      where: period.abastecimentoWhere,
      _count: { _all: true },
      _sum: { qtdlitro: true, valortotal: true, kmpercorrido: true },
    }),
    prisma.servico.aggregate({
      where: period.servicoWhere,
      _count: { _all: true },
      _sum: { valor: true, maodeobra: true, valorpecas: true },
    }),
    prisma.abastecimento.groupBy({
      by: ['codigoveiculo', 'nomeveiculo'],
      where: period.abastecimentoWhere,
      _count: { _all: true },
      _sum: { qtdlitro: true, valortotal: true, kmpercorrido: true },
      orderBy: { nomeveiculo: 'asc' },
    }),
    prisma.servico.groupBy({
      by: ['codigoveiculo', 'nomeveiculo'],
      where: period.servicoWhere,
      _count: { _all: true },
      _sum: { valor: true },
    }),
    prisma.veiculo.findMany({ orderBy: { nome: 'asc' } }),
    getStockBelowMinimum(),
  ]);

  const liters = decimalString(fuel._sum.qtdlitro);
  const kilometers = Number(fuel._sum.kmpercorrido ?? 0);
  const fuelCost = decimalString(fuel._sum.valortotal);
  const serviceCost = decimalString(maintenance._sum.valor);
  const fuelCents = toCents(fuelCost);
  const serviceCents = toCents(serviceCost);
  const operationalCost = centsString(fuelCents + serviceCents);
  const litersNumber = Number(liters);
  const efficiency = litersNumber > 0 ? numberString(kilometers / litersNumber, 2) : null;

  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const byVehicle = new Map();
  for (const row of fuelByVehicle) {
    const key = vehicleKey(row.codigoveiculo);
    const vehicle = vehicleById.get(row.codigoveiculo);
    byVehicle.set(key, {
      codigo: vehicle?.codigo ?? row.codigoveiculo,
      nome: row.nomeveiculo || vehicle?.nome || 'Veículo não identificado',
      litros: decimalString(row._sum.qtdlitro),
      custo_combustivel: decimalString(row._sum.valortotal),
      km: Number(row._sum.kmpercorrido ?? 0),
      abastecimentos: row._count._all,
      custo_servicos: '0.00',
      servicos: 0,
    });
  }
  for (const row of servicesByVehicle) {
    const key = vehicleKey(row.codigoveiculo);
    const vehicle = vehicleById.get(row.codigoveiculo);
    const item = byVehicle.get(key) ?? {
      codigo: vehicle?.codigo ?? row.codigoveiculo,
      nome: row.nomeveiculo || vehicle?.nome || 'Veículo não identificado',
      litros: '0',
      custo_combustivel: '0.00',
      km: 0,
      abastecimentos: 0,
      custo_servicos: '0.00',
      servicos: 0,
    };
    item.custo_servicos = decimalString(row._sum.valor);
    item.servicos = row._count._all;
    byVehicle.set(key, item);
  }

  const vehiclesSummary = [...byVehicle.values()]
    .sort((a, b) => String(a.nome ?? '').localeCompare(String(b.nome ?? ''), 'pt-BR', { sensitivity: 'base' }))
    .map((item) => ({
      ...item,
      custo_total: addMoney(item.custo_combustivel, item.custo_servicos),
      km_litro: Number(item.litros) > 0 ? numberString(item.km / Number(item.litros), 2) : null,
    }));

  return {
    filtros: { inicio: period.inicio, fim: period.fim, veiculo_id: period.veiculo_id },
    veiculos: vehicles.map((vehicle) => ({ id: vehicle.id, codigo: vehicle.codigo, nome: vehicle.nome })),
    combustivel: {
      registros: fuel._count._all,
      litros: liters,
      custo: fuelCost,
      km: kilometers,
    },
    manutencao: {
      registros: maintenance._count._all,
      custo: serviceCost,
      mao_obra: decimalString(maintenance._sum.maodeobra),
      pecas: decimalString(maintenance._sum.valorpecas),
    },
    litros_total: liters,
    km_total: kilometers,
    custo_combustivel: fuelCost,
    custo_servicos: serviceCost,
    custo_operacional: operationalCost,
    eficiencia: efficiency,
    veiculos_resumo: vehiclesSummary,
    estoque_baixo: stock.items,
    total_estoque_baixo: stock.total,
  };
}

function csvCell(value) {
  const text = value == null ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export async function getRelatorioOperacionalCsv(query = {}) {
  const report = await getRelatorioOperacional(query);
  const rows = [[
    'Codigo veiculo', 'Veiculo', 'Abastecimentos', 'Litros', 'Km',
    'Custo combustivel', 'Servicos', 'Custo servicos', 'Custo operacional', 'Km por litro',
  ]];
  for (const item of report.veiculos_resumo) {
    rows.push([
      item.codigo, item.nome, item.abastecimentos, item.litros, item.km,
      item.custo_combustivel, item.servicos, item.custo_servicos,
      item.custo_total, item.km_litro ?? '',
    ]);
  }
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(';')).join('\r\n')}`;
}

function parseTitlesPagarDate(value, label) {
  const raw = String(value ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw httpError(`Informe uma data válida para ${label}.`);
  const date = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) {
    throw httpError(`Informe uma data válida para ${label}.`);
  }
  return date;
}

function titleAmountCents(value) {
  const raw = String(value ?? '0').trim();
  const negative = raw.startsWith('-');
  const [whole = '0', fraction = ''] = raw.replace(/^-/, '').split('.');
  const cents = BigInt(whole || '0') * 100n + BigInt((fraction + '00').slice(0, 2));
  return negative ? -cents : cents;
}

function titleAmountString(cents) {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  return `${negative ? '-' : ''}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
}

export async function getTitulosPagarReport(params = {}) {
  const tipo = String(params.tipo ?? '').trim().toLowerCase();
  if (!['aberto', 'pago', 'todos'].includes(tipo)) throw httpError('Selecione Aberto, Pago ou Todos.');
  const contaValue = String(params.conta ?? '').trim();
  let conta;
  if (contaValue) {
    if (!/^\d+$/.test(contaValue)) throw httpError('Informe uma conta de credor válida.');
    conta = Number(contaValue);
    if (!Number.isSafeInteger(conta) || conta < 1 || conta > 2147483647) {
      throw httpError('Informe uma conta de credor válida.');
    }
  }
  const inicio = parseTitlesPagarDate(params.inicio, 'data inicial');
  const fim = parseTitlesPagarDate(params.fim, 'data final');
  if (inicio > fim) throw httpError('A data inicial não pode ser posterior à data final.');
  const endExclusive = new Date(fim.getTime() + 24 * 60 * 60 * 1000);
  const openWhere = { pagamento: null, vencimento: { gte: inicio, lt: endExclusive } };
  const paidWhere = { pagamento: { gte: inicio, lt: endExclusive } };
  const where = {
    ...(conta ? { conta } : {}),
    ...(tipo === 'aberto' ? openWhere : tipo === 'pago' ? paidWhere : { OR: [openWhere, paidWhere] }),
  };
  const titles = await prisma.tituloPagar.findMany({
    where,
    orderBy: [{ vencimento: 'asc' }, { id: 'asc' }],
  });
  const openTotal = titles
    .filter((title) => !title.pagamento)
    .reduce((total, title) => total + titleAmountCents(title.valorreal), 0n);
  const paidTotal = titles
    .filter((title) => title.pagamento)
    .reduce((total, title) => total + titleAmountCents(title.valorpago), 0n);

  return {
    tipo,
    conta: conta ?? null,
    inicio: inicio.toISOString().slice(0, 10),
    fim: fim.toISOString().slice(0, 10),
    items: titles.map((title) => ({
      ...title,
      id: title.id.toString(),
      valor: title.pagamento ? title.valorpago : title.valorreal,
    })),
    totais: {
      aberto: titleAmountString(openTotal),
      pago: titleAmountString(paidTotal),
      todos: titleAmountString(openTotal + paidTotal),
    },
  };
}
