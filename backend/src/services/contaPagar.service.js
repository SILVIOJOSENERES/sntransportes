import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

const MAX = { documento: 15, referencia: 30 };
function httpError(message, status = 400) { const e = new Error(message); e.status = status; return e; }
function parseId(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError('Identificador de título inválido.');
  const n = BigInt(raw);
  if (n < 1n) throw httpError('Identificador de título inválido.');
  return n;
}
function parseConta(value) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) throw httpError('Credor inválido.');
  return n;
}
function optionalText(value, field, max) {
  const v = value == null ? '' : String(value).trim();
  if (v.length > max) throw httpError(`O campo ${field} deve ter no máximo ${max} caracteres.`);
  return v || null;
}
function optionalDate(value, field) {
  if (value == null || value === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) throw httpError(`Informe uma data válida para ${field}.`);
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw httpError(`Informe uma data válida para ${field}.`);
  return date;
}
function optionalMoney(value, field) {
  if (value == null || value === '') return null;
  const raw = String(value).trim().replace(',', '.');
  if (!/^-?\d{1,16}(\.\d{1,2})?$/.test(raw)) throw httpError(`${field} deve possuir até 16 dígitos inteiros e 2 decimais.`);
  try { return new Prisma.Decimal(raw); } catch { throw httpError(`Valor inválido para ${field}.`); }
}
function normalize(body = {}) {
  return {
    documento: optionalText(body.documento, 'Documento', MAX.documento),
    vencimento: optionalDate(body.vencimento, 'Vencimento'),
    pagamento: optionalDate(body.pagamento, 'Data do pagamento'),
    valorreal: optionalMoney(body.valorreal, 'A pagar'),
    valorpago: optionalMoney(body.valorpago, 'Valor pago'),
    referencia: optionalText(body.referencia, 'Referência', MAX.referencia),
  };
}
function decimal(value) { return new Prisma.Decimal(value == null ? 0 : value); }
function saldoDo(titulo) { return decimal(titulo.valorreal).minus(decimal(titulo.valorpago)); }
function localDateString(date = new Date()) {
  const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, '0'); const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function dateString(value) { return value ? value.toISOString().slice(0, 10) : null; }
function serializeTitle(item) { return { ...item, id: item.id.toString() }; }
function statusOf(titulo, today) {
  const saldo = saldoDo(titulo);
  if (saldo.lte(0)) return 'quitado';
  if (titulo.vencimento && dateString(titulo.vencimento) < today) return 'vencido';
  return 'aberto';
}

// Espelha contas_pagar_list: filtros de credor, termo e situação; ordem por vencimento/id; máximo 500.
export async function listContasPagar(params = {}) {
  const termo = String(params.q ?? '').trim();
  const contaTerm = String(params.conta ?? '').trim();
  const status = ['aberto', 'vencido', 'quitado'].includes(params.status) ? params.status : '';
  const where = {};
  if (/^\d+$/.test(contaTerm) && Number.isSafeInteger(Number(contaTerm)) && Number(contaTerm) <= 2147483647) where.conta = Number(contaTerm);
  if (termo) {
    where.OR = [
      { documento: { contains: termo, mode: 'insensitive' } },
      { descricao: { contains: termo, mode: 'insensitive' } },
      { referencia: { contains: termo, mode: 'insensitive' } },
      ...( /^\d+$/.test(termo) && Number.isSafeInteger(Number(termo)) && Number(termo) <= 2147483647 ? [{ conta: Number(termo) }] : []),
    ];
  }
  const [raw, credores] = await Promise.all([
    prisma.tituloPagar.findMany({ where, orderBy: [{ vencimento: 'asc' }, { id: 'asc' }] }),
    prisma.planoconta.findMany({ orderBy: [{ descricao: 'asc' }, { conta: 'asc' }] }),
  ]);
  const today = localDateString();
  const filtered = raw.filter((item) => !status || statusOf(item, today) === status);
  const items = filtered.slice(0, 500).map((item) => ({ ...serializeTitle(item), saldo: saldoDo(item).toFixed(2), situacao: statusOf(item, today) }));
  return { items, credores, total: filtered.length, pageSize: 500, filtros: { q: termo, conta: contaTerm, status } };
}

export async function getContaPagar(idValue) {
  let id; try { id = parseId(idValue); } catch { return null; }
  const item = await prisma.tituloPagar.findUnique({ where: { id } });
  return item ? serializeTitle(item) : null;
}

export async function getCredorForTitulo(contaValue) {
  let conta; try { conta = parseConta(contaValue); } catch { return null; }
  return prisma.planoconta.findUnique({ where: { conta } });
}

// No Django, conta e descricao vêm do credor selecionado; não são campos editáveis no TituloPagarForm.
export async function createContaPagar(contaValue, body) {
  const conta = parseConta(contaValue);
  const credor = await prisma.planoconta.findUnique({ where: { conta } });
  if (!credor) throw httpError('Credor não encontrado.', 404);
  const data = normalize(body);
  const item = await prisma.tituloPagar.create({ data: { ...data, conta: credor.conta, descricao: credor.descricao } });
  return serializeTitle(item);
}

export async function updateContaPagar(idValue, body) {
  const id = parseId(idValue);
  const current = await prisma.tituloPagar.findUnique({ where: { id } });
  if (!current) return null;
  const credor = current.conta == null ? null : await prisma.planoconta.findUnique({ where: { conta: current.conta } });
  if (!credor) throw httpError('O credor vinculado a este título não foi encontrado; a atualização foi cancelada.', 409);
  const data = normalize(body);
  const item = await prisma.tituloPagar.update({ where: { id }, data: { ...data, conta: credor.conta, descricao: credor.descricao } });
  return serializeTitle(item);
}

export async function deleteContaPagar(idValue) {
  const id = parseId(idValue);
  const current = await prisma.tituloPagar.findUnique({ where: { id } });
  if (!current) return null;
  return prisma.tituloPagar.delete({ where: { id } });
}
