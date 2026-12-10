import { prisma } from '../config/prisma.js';

const LIMITS = {
  descricao: 40, razaosocial: 40, rua: 60, bairro: 30, cidade: 30,
  uf: 2, cep: 10, fone: 14, fax: 14, celular: 14,
  email: 60, contato: 30, site: 60,
};

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseConta(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError('Informe um código numérico válido.');
  const conta = Number(raw);
  if (!Number.isSafeInteger(conta) || conta < 1 || conta > 2147483647) {
    throw httpError('O código deve ser um inteiro positivo válido.');
  }
  return conta;
}

function text(value, field, max) {
  const result = value == null ? '' : String(value).trim();
  if (result.length > max) throw httpError(`O campo ${field} deve ter no máximo ${max} caracteres.`);
  return result;
}

function normalize(body = {}) {
  const conta = parseConta(body.conta);
  // No CredorForm do Django, somente conta e descricao são obrigatórios.
  const descricao = text(body.descricao, 'Nome', LIMITS.descricao);
  if (!descricao) throw httpError('O nome do credor é obrigatório.');

  const data = { conta, descricao };
  for (const [field, max] of Object.entries(LIMITS)) {
    if (field === 'descricao') continue;
    data[field] = text(body[field], field, max);
  }
  return data;
}

export async function listCredores({ q = '', page: pageValue = 1 } = {}) {
  const termo = String(q ?? '').trim();
  const parsedPage = Number.parseInt(pageValue, 10);
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const pageSize = 5;
  const where = termo ? {
    OR: [
      { descricao: { contains: termo } },
      { razaosocial: { contains: termo } },
      { fone: { contains: termo } },
      { fax: { contains: termo } },
      { celular: { contains: termo } },
      { contato: { contains: termo } },
      { email: { contains: termo } },
      { cidade: { contains: termo } },
      { rua: { contains: termo } },
      { bairro: { contains: termo } },
      ...( /^\d+$/.test(termo) && Number.isSafeInteger(Number(termo)) && Number(termo) <= 2147483647 ? [{ conta: Number(termo) }] : []),
    ],
  } : {};
  const [items, total] = await Promise.all([
    prisma.planoconta.findMany({
      where,
      orderBy: [{ conta: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.planoconta.count({ where }),
  ]);
  return { items, total, page, pageSize };
}

export async function getCredor(contaValue) {
  let conta;
  try { conta = parseConta(contaValue); } catch { return null; }
  return prisma.planoconta.findUnique({ where: { conta } });
}

export async function nextCredorCode() {
  const result = await prisma.planoconta.aggregate({ _max: { conta: true } });
  return (result._max.conta ?? 0) + 1;
}

export async function createCredor(body) {
  const data = normalize(body);
  try {
    return await prisma.$transaction(async (tx) => {
      const lockName = 'sntransportes.planoconta.conta';
      const lockResult = await tx.$queryRaw`SELECT GET_LOCK(${lockName}, 10) AS acquired`;
      if (Number(lockResult[0]?.acquired) !== 1) {
        throw httpError('Não foi possível reservar uma conta para o credor. Tente novamente.', 409);
      }

      try {
        const lastCode = await tx.planoconta.aggregate({ _max: { conta: true } });
        const nextCode = (lastCode._max.conta ?? 0) + 1;
        if (nextCode > 2147483647) throw httpError('Não há mais contas disponíveis para credores.', 409);
        if (data.conta !== nextCode) {
          throw httpError('A conta deve seguir a sequência automática. Atualize o formulário e tente novamente.', 409);
        }
        return await tx.planoconta.create({ data });
      } finally {
        await tx.$queryRaw`SELECT RELEASE_LOCK(${lockName}) AS released`;
      }
    });
  } catch (error) {
    if (error.code === 'P2002') throw httpError('Este código já está cadastrado.', 409);
    throw error;
  }
}

export async function updateCredor(contaValue, body) {
  const current = await getCredor(contaValue);
  if (!current) return null;
  const data = normalize(body);
  if (data.conta !== current.conta) throw httpError('A conta é sequencial e não pode ser alterada.', 400);
  try {
    return await prisma.planoconta.update({ where: { conta: current.conta }, data });
  } catch (error) {
    if (error.code === 'P2002') throw httpError('Este código já está cadastrado.', 409);
    throw error;
  }
}

export async function deleteCredor(contaValue) {
  const current = await getCredor(contaValue);
  if (!current) return null;
  return prisma.$transaction(async (tx) => {
    // Regra literal de credor_delete no Django: impedir exclusão se TITULOP.CONTA estiver vinculado.
    const vinculados = await tx.tituloPagar.count({ where: { conta: current.conta } });
    if (vinculados > 0) {
      throw httpError('Não é possível excluir este credor: existem títulos a pagar vinculados.', 409);
    }
    return tx.planoconta.delete({ where: { conta: current.conta } });
  });
}
