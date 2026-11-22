import { prisma } from '../config/prisma.js';

// Campos e limites extraídos de Cliente em models.py e ClienteForm em forms.py.
const stringFields = {
  nome: 40, rua: 60, bairro: 20, cidade: 20, estado: 2, fone: 14,
  celular: 14, contato: 20, cpf: 20, rg: 20, tipo: 1, email: 60, obs: 200,
};
const integerFields = { diaaniversario: [1, 30], mesaniversario: [1, 12] };

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function parseDate(value) {
  if (value === '' || value == null) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) throw badRequest('Data de nascimento inválida.');
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw badRequest('Data de nascimento inválida.');
  }
  return date;
}

async function normalizePayload(body, currentCode = null) {
  const codigo = Number(body.codigo);
  if (!Number.isInteger(codigo)) throw badRequest('Informe um código inteiro para o cliente.');
  if (currentCode === null || codigo !== currentCode) {
    const existing = await prisma.cliente.findUnique({ where: { codigo } });
    if (existing) {
      const error = new Error('Já existe um cliente com este código.');
      error.status = 409;
      throw error;
    }
  }

  const data = { codigo };
  for (const [field, max] of Object.entries(stringFields)) {
    let value = body[field] == null ? '' : String(body[field]);
    if (field === 'estado') value = value.trim().toUpperCase();
    if (value.length > max) throw badRequest(`${field}: máximo de ${max} caracteres.`);
    data[field] = value === '' ? null : value;
  }
  if (!data.nome) throw badRequest('O nome / razão social do cliente é obrigatório.');
  for (const [field, [min, max]] of Object.entries(integerFields)) {
    const raw = body[field];
    if (raw === '' || raw == null) data[field] = null;
    else {
      const value = Number(raw);
      if (!Number.isInteger(value) || value < min || value > max) {
        throw badRequest(`${field === 'diaaniversario' ? 'Dia' : 'Mês'} do aniversário deve estar entre ${min} e ${max}.`);
      }
      data[field] = value;
    }
  }
  data.nascimento = parseDate(body.nascimento);
  return data;
}

export async function listClientes({ q = '', page = '1' }) {
  const search = String(q).trim();
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  // O Django usa istartswith para nome e igualdade para código numérico.
  const where = search ? {
    OR: [
      { nome: { startsWith: search, mode: 'insensitive' } },
      ...( /^\d+$/.test(search) ? [{ codigo: Number(search) }] : []),
    ],
  } : {};
  const [items, total] = await Promise.all([
    prisma.cliente.findMany({
      where,
      orderBy: [{ nome: 'asc' }, { codigo: 'asc' }],
      skip: (currentPage - 1) * 300,
      take: 300,
    }),
    prisma.cliente.count({ where }),
  ]);
  return { items, total, page: currentPage, pageSize: 300 };
}

export async function getCliente(codigo) {
  return prisma.cliente.findUnique({ where: { codigo: Number(codigo) } });
}

export async function createCliente(body) {
  return prisma.cliente.create({ data: await normalizePayload(body) });
}

export async function updateCliente(codigo, body) {
  const current = await getCliente(codigo);
  if (!current) return null;
  const data = await normalizePayload(body, Number(codigo));
  return prisma.cliente.update({ where: { codigo: Number(codigo) }, data });
}

export async function deleteCliente(codigo) {
  const current = await getCliente(codigo);
  if (!current) return null;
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
