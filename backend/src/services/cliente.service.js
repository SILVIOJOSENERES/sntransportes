import { prisma } from '../config/prisma.js';

const PAGE_SIZE = 10;

const stringFields = {
  nome: 40, rua: 60, bairro: 20, cidade: 20, estado: 2, fone: 14,
  celular: 14, contato: 20, email: 60, obs: 200,
};

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function handleDuplicateCode(error) {
  if (error?.code === 'P2002') {
    const conflict = new Error('Já existe um cliente com este código.');
    conflict.status = 409;
    throw conflict;
  }
  throw error;
}

async function normalizePayload(body, codigo, isNew = false) {
  const data = { codigo };
  for (const [field, max] of Object.entries(stringFields)) {
    if (!Object.hasOwn(body, field)) continue;
    let value = body[field] == null ? '' : String(body[field]);
    if (field === 'estado') value = value.trim().toUpperCase();
    if (value.length > max) throw badRequest(`${field}: máximo de ${max} caracteres.`);
    data[field] = value === '' ? null : value;
  }
  if (!data.nome) throw badRequest('O nome / razão social do cliente é obrigatório.');
  const tipo = String(body.tipo ?? '').trim().toUpperCase();
  if (!['PF', 'PJ'].includes(tipo)) throw badRequest('Selecione o tipo de cliente: PF ou PJ.');
  data.tipo = tipo;

  const cpfCnpj = String(body.cpf_cnpj ?? '').replace(/\D/g, '');
  const expectedLength = tipo === 'PF' ? 11 : 14;
  if (cpfCnpj && cpfCnpj.length !== expectedLength) {
    throw badRequest(`Informe ${tipo === 'PF' ? 'um CPF com 11' : 'um CNPJ com 14'} dígitos.`);
  }
  data.cpf_cnpj = cpfCnpj || null;
  if (isNew) {
    const now = new Date();
    data.cadastro = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }
  return data;
}

export async function listClientes({ q = '', page = '1' }) {
  const search = String(q).trim();
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const documentSearch = search.replace(/\D/g, '');
  const where = search ? {
    OR: [
      { nome: { contains: search } },
      { contato: { contains: search } },
      ...(documentSearch ? [{ cpf_cnpj: { contains: documentSearch } }] : []),
      ...( /^\d+$/.test(search) && Number.isSafeInteger(Number(search)) && Number(search) <= 2147483647 ? [{ codigo: Number(search) }] : []),
    ],
  } : {};
  const [items, total] = await Promise.all([
    prisma.cliente.findMany({
      where,
      orderBy: [{ nome: 'asc' }, { codigo: 'asc' }],
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.cliente.count({ where }),
  ]);
  return { items, total, page: currentPage, pageSize: PAGE_SIZE };
}

export async function getCliente(codigo) {
  return prisma.cliente.findUnique({ where: { codigo: Number(codigo) } });
}

export async function createCliente(body) {
  return prisma.$transaction(async (tx) => {
    const lockName = 'sntransportes.cliente.codigo';
    const lockResult = await tx.$queryRaw`SELECT GET_LOCK(${lockName}, 10) AS acquired`;
    if (Number(lockResult[0]?.acquired) !== 1) {
      const error = new Error('Não foi possível reservar um código para o cliente. Tente novamente.');
      error.status = 409;
      throw error;
    }

    try {
      const aggregate = await tx.cliente.aggregate({ _max: { codigo: true } });
      const codigo = (aggregate._max.codigo ?? 0) + 1;
      if (codigo > 2147483647) {
        const error = new Error('Não há mais códigos disponíveis para clientes.');
        error.status = 409;
        throw error;
      }
      const data = await normalizePayload(body, codigo, true);
      return await tx.cliente.create({ data });
    } catch (error) {
      handleDuplicateCode(error);
    } finally {
      await tx.$queryRaw`SELECT RELEASE_LOCK(${lockName}) AS released`;
    }
  });
}

export async function updateCliente(codigo, body) {
  const current = await getCliente(codigo);
  if (!current) return null;
  const data = await normalizePayload(body, Number(codigo));
  try { return await prisma.cliente.update({ where: { codigo: Number(codigo) }, data }); }
  catch (error) { handleDuplicateCode(error); }
}

export async function deleteCliente(codigo) {
  const current = await getCliente(codigo);
  if (!current) return null;
  const viagens = await prisma.viagem.count({ where: { clienteCodigo: Number(codigo) } });
  if (viagens > 0) {
    const conflict = new Error('Não é possível excluir este cliente: existem viagens cadastradas para ele.');
    conflict.status = 409;
    throw conflict;
  }
  try {
    await prisma.cliente.delete({ where: { codigo: Number(codigo) } });
  } catch (error) {
    // Não remover títulos/viagens associados automaticamente. O template Django
    // alerta para verificar vínculos financeiros antes da exclusão.
    if (['P2003', 'P2014'].includes(error.code)) {
      const conflict = new Error('Este cliente possui registros relacionados. Verifique viagens e títulos financeiros antes de excluir.');
      conflict.status = 409;
      throw conflict;
    }
    throw error;
  }
  return current;
}
