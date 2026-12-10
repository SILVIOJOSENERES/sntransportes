import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

const PAGE_SIZE = 5;
const MAX_ID = 2147483647;

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function alunoCode(value) {
  const code = Number(value);
  if (!Number.isSafeInteger(code) || code < 1 || code > MAX_ID) throw httpError('Código do aluno inválido.');
  return code;
}

function parseDate(value, field) {
  const raw = String(value ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw httpError(`Informe uma data válida para ${field}.`);
  const date = new Date(`${raw}T12:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) throw httpError(`Informe uma data válida para ${field}.`);
  return date;
}

function serializeTitle(title) {
  return { ...title, id: title.id.toString() };
}

export async function listAlunos(params = {}) {
  const term = String(params.q ?? '').trim();
  const page = Math.max(1, Number.parseInt(params.page, 10) || 1);
  const numericCode = /^\d+$/.test(term) ? Number(term) : null;
  const where = term ? {
    OR: [
      { nome: { contains: term } },
      { matricula01: { contains: term } },
      { matricula02: { contains: term } },
      { matricula03: { contains: term } },
      ...(Number.isSafeInteger(numericCode) && numericCode <= MAX_ID ? [{ codigo: numericCode }] : []),
    ],
  } : {};
  const [items, total] = await Promise.all([
    prisma.aluno.findMany({
      where,
      select: { codigo: true, nome: true, bairro: true, fone1: true, fone2: true, celular: true, matricula01: true, matricula02: true, matricula03: true },
      orderBy: [{ nome: 'asc' }, { codigo: 'asc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.aluno.count({ where }),
  ]);
  return { items, total, page, pageSize: PAGE_SIZE };
}

export async function listTitles(codeValue) {
  const aluno = alunoCode(codeValue);
  const titles = await prisma.tituloReceber.findMany({
    where: { aluno, tipo: 'A' },
    orderBy: [{ vencimento: 'asc' }, { id: 'asc' }],
  });
  return titles.map(serializeTitle);
}

export async function generateTitles(body = {}) {
  const alunoCodigo = alunoCode(body.aluno);
  const mesInicial = Number(body.mesInicial);
  const ano = Number(body.ano);
  const quantidade = Number(body.quantidade);
  if (!Number.isInteger(mesInicial) || mesInicial < 1 || mesInicial > 12) throw httpError('Selecione um mês inicial válido.');
  const currentYear = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric' }).format(new Date()));
  if (!Number.isInteger(ano) || ano < currentYear || ano > currentYear + 1) throw httpError('Selecione o ano atual ou o próximo ano.');
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 12) throw httpError('A quantidade de boletos deve ser de 01 a 12.');

  return prisma.$transaction(async (tx) => {
    const aluno = await tx.aluno.findUnique({ where: { codigo: alunoCodigo } });
    if (!aluno) throw httpError('Aluno não encontrado.', 404);
    const vencimentoDia = Number(aluno.diadevencimento);
    if (!Number.isInteger(vencimentoDia) || vencimentoDia < 1 || vencimentoDia > 31) {
      throw httpError('Cadastre um dia de vencimento válido para este aluno antes de gerar os boletos.');
    }

    const generated = [];
    let skipped = 0;
    const monthsAvailable = Math.min(quantidade, 13 - mesInicial);
    for (let offset = 0; offset < monthsAvailable; offset += 1) {
      const monthIndex = mesInicial - 1 + offset;
      const month = (monthIndex % 12) + 1;
      const existing = await tx.tituloReceber.findFirst({ where: { aluno: alunoCodigo, ano, mes: month } });
      if (existing) { skipped += 1; continue; }
      const day = Math.min(vencimentoDia, new Date(Date.UTC(ano, month, 0)).getUTCDate());
      const vencimento = new Date(Date.UTC(ano, month - 1, day, 12));
      const title = await tx.tituloReceber.create({
        data: {
          aluno: alunoCodigo,
          ano,
          mes: month,
          vencimento,
          valor_real: aluno.valor == null ? null : new Prisma.Decimal(aluno.valor.toString()),
          nome: aluno.nome,
          tipo: 'A',
        },
      });
      generated.push(serializeTitle(title));
    }
    return { generated, skipped };
  });
}

export async function recordPayment(idValue, body = {}) {
  const rawId = String(idValue ?? '').trim();
  if (!/^\d+$/.test(rawId)) throw httpError('Identificador do título inválido.');
  const id = BigInt(rawId);
  if (id < 1n || id > 9223372036854775807n) throw httpError('Identificador do título inválido.');
  const doc = String(body.doc ?? '').trim();
  if (!doc) throw httpError('Informe o Nosso Número.');
  if (doc.length > 30) throw httpError('O Nosso Número deve ter no máximo 30 caracteres.');
  const pagamento = parseDate(body.pagamento, 'data do pagamento');
  const title = await prisma.tituloReceber.findUnique({ where: { id } });
  if (!title || title.tipo !== 'A') return null;
  return serializeTitle(await prisma.tituloReceber.update({ where: { id }, data: { doc, pagamento } }));
}

export async function deleteTitle(idValue) {
  const rawId = String(idValue ?? '').trim();
  if (!/^\d+$/.test(rawId)) throw httpError('Identificador do título inválido.');
  const id = BigInt(rawId);
  if (id < 1n || id > 9223372036854775807n) throw httpError('Identificador do título inválido.');
  const title = await prisma.tituloReceber.findUnique({ where: { id } });
  if (!title || title.tipo !== 'A') return null;
  await prisma.tituloReceber.delete({ where: { id } });
  return title;
}

export async function getReport(codeValue, params = {}) {
  const aluno = alunoCode(codeValue);
  const tipo = String(params.tipo ?? '').trim().toLowerCase();
  if (!['aberto', 'pago', 'todos'].includes(tipo)) throw httpError('Selecione Aberto, Pago ou Todos.');
  const inicio = parseDate(params.inicio, 'data inicial');
  const fim = parseDate(params.fim, 'data final');
  if (inicio > fim) throw httpError('A data inicial não pode ser posterior à data final.');
  inicio.setUTCHours(0, 0, 0, 0);
  fim.setUTCHours(0, 0, 0, 0);
  const endExclusive = new Date(fim.getTime() + 24 * 60 * 60 * 1000);
  const openWhere = { pagamento: null, vencimento: { gte: inicio, lt: endExclusive } };
  const paidWhere = { pagamento: { gte: inicio, lt: endExclusive } };
  const where = {
    aluno,
    tipo: 'A',
    ...(tipo === 'aberto' ? openWhere : tipo === 'pago' ? paidWhere : { OR: [openWhere, paidWhere] }),
  };
  const [alunoInfo, titles] = await Promise.all([
    prisma.aluno.findUnique({ where: { codigo: aluno }, select: { codigo: true, nome: true } }),
    prisma.tituloReceber.findMany({ where, orderBy: [{ vencimento: 'asc' }, { id: 'asc' }] }),
  ]);
  if (!alunoInfo) throw httpError('Aluno não encontrado.', 404);
  const totalAberto = titles.filter((item) => !item.pagamento).reduce((sum, item) => sum + Math.round(Number(item.valor_real ?? 0) * 100), 0);
  const totalPago = titles.filter((item) => item.pagamento).reduce((sum, item) => sum + Math.round(Number(item.valor_real ?? 0) * 100), 0);
  return {
    aluno: alunoInfo,
    tipo,
    inicio: inicio.toISOString().slice(0, 10),
    fim: fim.toISOString().slice(0, 10),
    items: titles.map(serializeTitle),
    totais: { aberto: (totalAberto / 100).toFixed(2), pago: (totalPago / 100).toFixed(2), todos: ((totalAberto + totalPago) / 100).toFixed(2) },
  };
}

export async function getAllTitlesReport(params = {}) {
  const tipo = String(params.tipo ?? '').trim().toLowerCase();
  if (!['aberto', 'pago', 'todos'].includes(tipo)) throw httpError('Selecione Aberto, Pago ou Todos.');
  const inicio = parseDate(params.inicio, 'data inicial');
  const fim = parseDate(params.fim, 'data final');
  if (inicio > fim) throw httpError('A data inicial não pode ser posterior à data final.');
  inicio.setUTCHours(0, 0, 0, 0);
  fim.setUTCHours(0, 0, 0, 0);
  const endExclusive = new Date(fim.getTime() + 24 * 60 * 60 * 1000);
  const openWhere = { pagamento: null, vencimento: { gte: inicio, lt: endExclusive } };
  const paidWhere = { pagamento: { gte: inicio, lt: endExclusive } };
  const where = {
    tipo: 'A',
    ...(tipo === 'aberto' ? openWhere : tipo === 'pago' ? paidWhere : { OR: [openWhere, paidWhere] }),
  };
  const titles = await prisma.tituloReceber.findMany({
    where,
    orderBy: [{ vencimento: 'asc' }, { id: 'asc' }],
  });
  const alunoCodes = [...new Set(titles.map((title) => title.aluno))];
  const alunos = alunoCodes.length ? await prisma.aluno.findMany({
    where: { codigo: { in: alunoCodes } },
    select: { codigo: true, nome: true },
  }) : [];
  const alunosByCode = new Map(alunos.map((aluno) => [aluno.codigo, aluno]));
  const totalAberto = titles.filter((item) => !item.pagamento).reduce((sum, item) => sum + Math.round(Number(item.valor_real ?? 0) * 100), 0);
  const totalPago = titles.filter((item) => item.pagamento).reduce((sum, item) => sum + Math.round(Number(item.valor_real ?? 0) * 100), 0);
  return {
    tipo,
    inicio: inicio.toISOString().slice(0, 10),
    fim: fim.toISOString().slice(0, 10),
    items: titles.map((title) => ({
      ...serializeTitle(title),
      aluno_nome: alunosByCode.get(title.aluno)?.nome ?? title.nome,
    })),
    totais: {
      aberto: (totalAberto / 100).toFixed(2),
      pago: (totalPago / 100).toFixed(2),
      todos: ((totalAberto + totalPago) / 100).toFixed(2),
    },
  };
}