import { prisma } from '../config/prisma.js';

// Campos e limites conferidos em apps/dashboard/models.py e EscolaForm em forms.py.
const stringFields = {
  nome: 40, rua: 40, bairro: 20, cidade: 20, uf: 2,
  fone1: 14, fone2: 14, contato: 14, cargocontato: 20,
};

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function normalizePayload(body, currentCode = null) {
  const codigoRaw = body.codigo;
  const codigo = Number(codigoRaw);
  if (codigoRaw === '' || codigoRaw == null || !Number.isInteger(codigo)) {
    throw httpError('Informe um código inteiro para a escola.');
  }

  if (currentCode === null || codigo !== currentCode) {
    const duplicate = await prisma.escola.findUnique({ where: { codigo } });
    if (duplicate) throw httpError('Já existe uma escola com este código.', 409);
  }

  const data = { codigo };
  for (const [field, maxLength] of Object.entries(stringFields)) {
    let value = body[field] == null ? '' : String(body[field]).trim();
    if (field === 'uf') value = value.toUpperCase();
    if (value.length > maxLength) {
      throw httpError(`${field}: máximo de ${maxLength} caracteres.`);
    }
    data[field] = value === '' ? null : value;
  }
  if (!data.nome) throw httpError('O nome da escola é obrigatório.');
  return data;
}

export async function listEscolas({ q = '', page = '1' } = {}) {
  const search = String(q).trim();
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  // Equivale ao Q(nome__icontains=termo) e, para termo numérico, código exato no Django.
  const where = search ? {
    OR: [
      { nome: { contains: search, mode: 'insensitive' } },
      ...( /^\d+$/.test(search) ? [{ codigo: Number(search) }] : []),
    ],
  } : {};
  const [items, total] = await Promise.all([
    prisma.escola.findMany({
      where,
      orderBy: { codigo: 'asc' },
      skip: (currentPage - 1) * 300,
      take: 300,
    }),
    prisma.escola.count({ where }),
  ]);
  return { items, total, page: currentPage, pageSize: 300 };
}

export async function getEscola(codigo) {
  return prisma.escola.findUnique({ where: { codigo: Number(codigo) } });
}

export async function createEscola(body) {
  return prisma.escola.create({ data: await normalizePayload(body) });
}

export async function updateEscola(codigo, body) {
  const oldCode = Number(codigo);
  const current = await getEscola(oldCode);
  if (!current) return null;
  const data = await normalizePayload(body, oldCode);
  return prisma.escola.update({ where: { codigo: oldCode }, data });
}

export async function deleteEscola(codigo) {
  const code = Number(codigo);
  const current = await getEscola(code);
  if (!current) return null;

  // Regra explícita do Django: não excluir escola referenciada por Aluno.escolacodigo.
  const linkedStudents = await prisma.aluno.count({ where: { escolacodigo: code } });
  if (linkedStudents > 0) {
    throw httpError('Não é possível excluir: existem alunos vinculados a esta escola.', 409);
  }
  await prisma.escola.delete({ where: { codigo: code } });
  return current;
}
