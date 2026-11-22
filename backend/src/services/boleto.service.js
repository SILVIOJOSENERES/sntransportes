import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseAlunoCodigo(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError('Informe um código de aluno válido.');
  const codigo = Number(raw);
  if (!Number.isSafeInteger(codigo) || codigo > 2147483647) throw httpError('Código de aluno fora do intervalo permitido.');
  return codigo;
}

function parseBigId(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError('Identificador inválido.');
  const id = BigInt(raw);
  if (id < 1n || id > 9223372036854775807n) throw httpError('Identificador inválido.');
  return id;
}

function dateOnly(value) {
  return value ? value.toISOString().slice(0, 10) : null;
}

function serializeQueueItem(item) {
  return {
    ...item,
    id: item.id.toString(),
    vencimento: dateOnly(item.vencimento),
    valor: new Prisma.Decimal(item.valor).toFixed(2),
  };
}

function serializeTitle(item) {
  return {
    ...item,
    id: item.id.toString(),
    vencimento: dateOnly(item.vencimento),
    pagamento: dateOnly(item.pagamento),
    valor_real: item.valor_real == null ? null : new Prisma.Decimal(item.valor_real).toFixed(2),
  };
}

function linhasBoleto(aluno) {
  const paiNome = String(aluno.painome ?? '').trim();
  const maeNome = String(aluno.maenome ?? '').trim();
  const responsavelNome = paiNome || maeNome || String(aluno.nome ?? '').trim();
  const responsavelCpf = paiNome
    ? String(aluno.pacpf ?? '').trim()
    : (maeNome ? String(aluno.maecpf ?? '').trim() : String(aluno.cpf ?? '').trim());
  const linha1 = `${responsavelNome}   ${responsavelCpf}  ${String(aluno.veiculonome ?? '').trim()}`.trim().slice(0, 80);
  const linha2 = `${String(aluno.rua ?? '').trim()}   ${String(aluno.bairro ?? '').trim()}  ${String(aluno.cidade ?? '').trim()}  ${String(aluno.uf ?? '').trim()}`.trim().slice(0, 80);
  return { linha1, linha2 };
}

function todayRecife() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

function parseQueueId(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError('Identificador do documento inválido.');
  const id = BigInt(raw);
  if (id < 1n || id > 9223372036854775807n) throw httpError('Identificador do documento inválido.');
  return id;
}

export async function listBoletos(params = {}) {
  const termo = String(params.q ?? '').trim();
  const alunoRaw = String(params.aluno ?? '').trim();
  const where = termo ? {
    OR: [
      { linha1: { contains: termo, mode: 'insensitive' } },
      { linha2: { contains: termo, mode: 'insensitive' } },
    ],
  } : {};

  const [queueRows, total, alunos] = await Promise.all([
    prisma.boletoFila.findMany({ where, orderBy: [{ vencimento: 'asc' }, { id: 'asc' }], take: 500 }),
    prisma.boletoFila.count({ where }),
    prisma.aluno.findMany({
      select: { codigo: true, nome: true },
      orderBy: [{ nome: 'asc' }, { codigo: 'asc' }],
      take: 500,
    }),
  ]);

  let alunoSelecionado = null;
  let titulos = [];
  if (alunoRaw) {
    if (!/^\d+$/.test(alunoRaw)) throw httpError('Código de aluno inválido.');
    const codigo = parseAlunoCodigo(alunoRaw);
    alunoSelecionado = await prisma.aluno.findUnique({
      where: { codigo },
      select: {
        codigo: true, nome: true, painome: true, maenome: true,
        veiculonome: true, rua: true, bairro: true, cidade: true, uf: true,
      },
    });
    if (!alunoSelecionado) throw httpError('Aluno não encontrado.', 404);
    const records = await prisma.tituloReceber.findMany({
      where: { aluno: codigo },
      select: { id: true, doc: true, vencimento: true, pagamento: true, valor_real: true },
      orderBy: [{ vencimento: 'asc' }, { id: 'asc' }],
      take: 500,
    });
    titulos = records.map(serializeTitle);
  }

  return {
    fila: queueRows.map(serializeQueueItem),
    total_fila: total,
    alunos,
    aluno_selecionado: alunoSelecionado,
    aluno_codigo: alunoRaw,
    titulos,
    termo,
    pageSize: 500,
  };
}

export async function addBoletoTitle(titleIdValue) {
  const titleId = parseBigId(titleIdValue);
  const titulo = await prisma.tituloReceber.findUnique({ where: { id: titleId } });
  if (!titulo) throw httpError('Título não encontrado.', 404);
  const aluno = await prisma.aluno.findUnique({ where: { codigo: titulo.aluno } });
  if (!aluno) throw httpError('Aluno vinculado ao título não foi encontrado.', 404);
  if (!titulo.vencimento || titulo.valor_real == null) {
    throw httpError('O título não possui vencimento ou valor para compor o documento.');
  }
  const { linha1, linha2 } = linhasBoleto(aluno);
  const created = await prisma.boletoFila.create({
    data: { vencimento: titulo.vencimento, valor: titulo.valor_real, linha1, linha2 },
  });
  return { item: serializeQueueItem(created), aluno_codigo: aluno.codigo, titulo: serializeTitle(titulo) };
}

export async function addAllBoletoTitles(alunoCodigoValue) {
  const codigo = parseAlunoCodigo(alunoCodigoValue);
  const aluno = await prisma.aluno.findUnique({ where: { codigo } });
  if (!aluno) throw httpError('Aluno não encontrado.', 404);
  const titulos = await prisma.tituloReceber.findMany({
    where: { aluno: codigo, vencimento: { not: null }, valor_real: { not: null } },
    select: { vencimento: true, valor_real: true },
    orderBy: [{ vencimento: 'asc' }, { id: 'asc' }],
  });
  if (!titulos.length) return { count: 0, aluno_codigo: codigo, message: 'Não há títulos com vencimento e valor para adicionar.' };
  const { linha1, linha2 } = linhasBoleto(aluno);
  const result = await prisma.boletoFila.createMany({
    data: titulos.map((titulo) => ({ vencimento: titulo.vencimento, valor: titulo.valor_real, linha1, linha2 })),
  });
  return { count: result.count, aluno_codigo: codigo, message: `${result.count} título(s) adicionado(s) à fila de impressão.` };
}

export async function removeBoleto(queueIdValue) {
  const id = parseQueueId(queueIdValue);
  try { await prisma.boletoFila.delete({ where: { id } }); }
  catch (error) {
    if (error?.code === 'P2025') throw httpError('Documento não encontrado na fila.', 404);
    throw error;
  }
  return { success: true };
}

export async function clearBoletoQueue() {
  const result = await prisma.boletoFila.deleteMany({});
  return { success: true, count: result.count };
}

export async function getBoletoPrintQueue() {
  const fila = await prisma.boletoFila.findMany({ orderBy: [{ vencimento: 'asc' }, { id: 'asc' }] });
  return { fila: fila.map(serializeQueueItem), data_emissao: todayRecife() };
}

export async function searchBoletoTitle(params = {}) {
  const documento = String(params.doc ?? '').trim();
  const alunoRaw = String(params.aluno ?? '').trim();
  let titulo = null;
  let aluno = null;
  if (documento && alunoRaw) {
    const codigo = parseAlunoCodigo(alunoRaw);
    aluno = await prisma.aluno.findUnique({ where: { codigo }, select: { codigo: true, nome: true } });
    if (!aluno) throw httpError('Aluno não encontrado.', 404);
    const record = await prisma.tituloReceber.findFirst({
      where: { doc: documento, aluno: codigo },
      orderBy: { id: 'asc' },
    });
    titulo = record ? serializeTitle(record) : null;
  }
  return { documento, aluno_codigo: alunoRaw, aluno, titulo };
}

export async function confirmBoletoPayment(titleIdValue) {
  const id = parseBigId(titleIdValue);
  const titulo = await prisma.tituloReceber.findUnique({ where: { id } });
  if (!titulo) throw httpError('Título não encontrado.', 404);
  if (titulo.pagamento) return { already_paid: true, message: 'Este título já possui data de pagamento.', titulo: serializeTitle(titulo) };
  const updated = await prisma.tituloReceber.update({
    where: { id },
    data: { pagamento: new Date(`${todayRecife()}T12:00:00.000Z`), valor_pago: titulo.valor_real },
  });
  return { already_paid: false, message: 'Pagamento registrado no título.', titulo: serializeTitle(updated) };
}
