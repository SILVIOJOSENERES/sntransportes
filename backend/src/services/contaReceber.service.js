import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

const MAX = { nome: 40, doc: 30 };
const INT_MIN = -2147483648;
const INT_MAX = 2147483647;
const BIGINT_MAX = 9223372036854775807n;

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseInteger(value, field, { required = false } = {}) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    if (required) throw httpError(`O campo ${field} é obrigatório.`);
    return null;
  }
  if (!/^-?\d+$/.test(raw)) throw httpError(`Informe um número inteiro válido para ${field}.`);
  const number = Number(raw);
  if (!Number.isSafeInteger(number) || number < INT_MIN || number > INT_MAX) {
    throw httpError(`O campo ${field} está fora do intervalo permitido.`);
  }
  return number;
}

function parseId(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError('Identificador do título inválido.');
  const id = BigInt(raw);
  if (id < 1n || id > BIGINT_MAX) throw httpError('Identificador do título inválido.');
  return id;
}

function text(value, field, max, { required = false } = {}) {
  const result = value == null ? '' : String(value).trim();
  if (required && !result) throw httpError(`O campo ${field} é obrigatório.`);
  if (result.length > max) throw httpError(`O campo ${field} deve ter no máximo ${max} caracteres.`);
  return result || null;
}

function dateValue(value, field, { required = false } = {}) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    if (required) throw httpError(`O campo ${field} é obrigatório.`);
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw httpError(`Informe uma data válida para ${field}.`);
  const parsed = new Date(`${raw}T12:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    throw httpError(`Informe uma data válida para ${field}.`);
  }
  return parsed;
}

function money(value, field, { required = false } = {}) {
  const raw = String(value ?? '').trim().replace(',', '.');
  if (!raw) {
    if (required) throw httpError(`O campo ${field} é obrigatório.`);
    return null;
  }
  if (!/^\d{1,16}(\.\d{1,2})?$/.test(raw)) {
    throw httpError(`${field} deve ser um valor não negativo com até 16 dígitos inteiros e 2 casas decimais.`);
  }
  try { return new Prisma.Decimal(raw); }
  catch { throw httpError(`Valor inválido para ${field}.`); }
}

function decimal(value) { return new Prisma.Decimal(value == null ? '0' : value.toString()); }
function saldoDo(titulo) { return decimal(titulo.valor_real).minus(decimal(titulo.valor_pago)); }
function dateString(value) { return value ? value.toISOString().slice(0, 10) : null; }
function todayRecife() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}
function statusOf(titulo, today) {
  const saldo = saldoDo(titulo);
  if (saldo.lte(0)) return 'quitado';
  if (titulo.vencimento && dateString(titulo.vencimento) < today) return 'vencido';
  return 'aberto';
}
function serialize(titulo, today = todayRecife()) {
  const saldo = saldoDo(titulo);
  return {
    ...titulo,
    id: titulo.id.toString(),
    saldo: saldo.toFixed(2),
    situacao: statusOf(titulo, today),
    codigo_viagem: titulo.codigo_viagem ?? null,
  };
}

function normalize(body = {}) {
  const tipo = String(body.tipo ?? '').trim().toUpperCase();
  if (!['A', 'C'].includes(tipo)) throw httpError('Selecione a origem do título: Aluno ou Cliente / viagem.');

  const aluno = parseInteger(body.aluno, tipo === 'A' ? 'Código do aluno' : 'Código do cliente', { required: true });
  const nome = text(body.nome, 'Nome do responsável', MAX.nome, { required: true });
  const vencimento = dateValue(body.vencimento, 'Vencimento', { required: true });
  const valor_real = money(body.valor_real, 'Valor do título', { required: true });
  const valor_pago = money(body.valor_pago, 'Valor recebido');
  if (valor_pago && valor_pago.gt(valor_real)) {
    throw httpError('O valor recebido não pode superar o valor do título.');
  }
  const codigoViagem = parseInteger(body.viagem, 'Viagem');
  if (codigoViagem != null && tipo !== 'C') {
    throw httpError('Vincule viagens somente a títulos do tipo Cliente / viagem.');
  }

  return {
    tipo,
    aluno,
    nome,
    ano: vencimento.getUTCFullYear(),
    mes: vencimento.getUTCMonth() + 1,
    vencimento,
    pagamento: dateValue(body.pagamento, 'Data do pagamento'),
    valor_real,
    valor_pago,
    doc: text(body.doc, 'Documento / referência', MAX.doc),
    codigoViagem,
  };
}

export async function listContasReceber(params = {}) {
  const termo = String(params.q ?? '').trim();
  const tipo = String(params.tipo ?? '').trim().toUpperCase();
  const status = String(params.status ?? '').trim().toLowerCase();
  if (tipo && !['A', 'C'].includes(tipo)) throw httpError('Filtro de tipo inválido.');
  if (status && !['aberto', 'vencido', 'quitado'].includes(status)) throw httpError('Filtro de situação inválido.');

  const where = {};
  if (tipo) where.tipo = tipo;
  if (termo) {
    const OR = [
      { nome: { contains: termo, mode: 'insensitive' } },
      { doc: { contains: termo, mode: 'insensitive' } },
    ];
    if (/^\d+$/.test(termo)) {
      const n = BigInt(termo);
      if (n <= BIGINT_MAX) OR.push({ id: n });
      const numeric = Number(termo);
      if (Number.isSafeInteger(numeric) && numeric >= INT_MIN && numeric <= INT_MAX) {
        OR.push({ aluno: numeric }, { codigo_viagem: numeric });
      }
    }
    where.OR = OR;
  }

  const today = todayRecife();
  // O status depende da diferença entre duas colunas (valor_real - valor_pago),
  // reproduzindo o annotate/ExpressionWrapper do Django sem arredondamento em JS.
  const records = await prisma.tituloReceber.findMany({
    where,
    orderBy: [{ vencimento: 'asc' }, { id: 'asc' }],
  });
  let filtered = records.map((item) => serialize(item, today));
  if (status) filtered = filtered.filter((item) => item.situacao === status);
  return { items: filtered.slice(0, 500), total: filtered.length, pageSize: 500 };
}

export async function getContaReceber(idValue) {
  let id;
  try { id = parseId(idValue); } catch { return null; }
  const item = await prisma.tituloReceber.findUnique({ where: { id } });
  return item ? serialize(item) : null;
}

export async function getContaReceberOptions() {
  const [alunos, clientes, viagens] = await Promise.all([
    prisma.aluno.findMany({ select: { codigo: true, nome: true }, orderBy: [{ nome: 'asc' }, { codigo: 'asc' }], take: 500 }),
    prisma.cliente.findMany({ select: { codigo: true, nome: true }, orderBy: [{ nome: 'asc' }, { codigo: 'asc' }], take: 500 }),
    prisma.viagem.findMany({
      select: {
        codigo_viagem: true, clienteCodigo: true, data_saida: true, origem: true, destino: true,
        cliente: { select: { codigo: true, nome: true } },
      },
      orderBy: [{ data_saida: 'desc' }, { codigo_viagem: 'desc' }],
      take: 500,
    }),
  ]);
  return { alunos, clientes, viagens };
}

async function resolveData(body, current = null) {
  const data = normalize(body);
  if (data.codigoViagem != null) {
    const viagem = await prisma.viagem.findUnique({
      where: { codigo_viagem: data.codigoViagem },
      include: { cliente: { select: { codigo: true, nome: true } } },
    });
    if (!viagem) throw httpError('A viagem selecionada não foi encontrada.');
    data.aluno = viagem.clienteCodigo;
    data.nome = String(viagem.cliente?.nome ?? '').slice(0, MAX.nome);
    data.codigo_viagem = viagem.codigo_viagem;
  } else if (!current) {
    // Regra do TituloReceberForm.save(): novo título sem viagem fica sem CODIGOVIAGEM.
    data.codigo_viagem = null;
  } else {
    // No update, o Django mantém codigo_viagem se o campo viagem for deixado vazio.
    data.codigo_viagem = current.codigo_viagem;
  }
  delete data.codigoViagem;
  return data;
}

export async function createContaReceber(body) {
  const data = await resolveData(body);
  const item = await prisma.tituloReceber.create({ data });
  return serialize(item);
}

export async function updateContaReceber(idValue, body) {
  let id;
  try { id = parseId(idValue); } catch { return null; }
  const current = await prisma.tituloReceber.findUnique({ where: { id } });
  if (!current) return null;
  const data = await resolveData(body, current);
  const item = await prisma.tituloReceber.update({ where: { id }, data });
  return serialize(item);
}

export async function deleteContaReceber(idValue) {
  let id;
  try { id = parseId(idValue); } catch { return null; }
  const current = await prisma.tituloReceber.findUnique({ where: { id } });
  if (!current) return null;
  await prisma.tituloReceber.delete({ where: { id } });
  return current;
}
