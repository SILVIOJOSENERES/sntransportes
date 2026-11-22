import { prisma } from '../config/prisma.js';

// Conversão fiel de VeiculoForm e das views veiculos_* do Django.
const NAME_MAX = 20;

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseCodigo(value) {
  const raw = String(value ?? '').trim();
  if (!raw) throw httpError('O código do veículo é obrigatório.');
  if (!/^\d+$/.test(raw)) throw httpError('Informe um código numérico válido.');
  const codigo = Number(raw);
  if (!Number.isSafeInteger(codigo) || codigo < -2147483648 || codigo > 2147483647) {
    throw httpError('O código deve ser um número inteiro válido.');
  }
  return codigo;
}

function normalizePayload(body = {}) {
  const codigo = parseCodigo(body.codigo);
  const nome = String(body.nome ?? '').trim();
  if (!nome) throw httpError('O nome do veículo é obrigatório.');
  if (nome.length > NAME_MAX) throw httpError(`O nome do veículo deve ter no máximo ${NAME_MAX} caracteres.`);
  return { codigo, nome };
}

export async function listVeiculos({ q = '', page = '1' } = {}) {
  const search = String(q).trim();
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const numeric = /^\d+$/.test(search) ? Number(search) : null;
  const where = search ? {
    OR: [
      { nome: { contains: search, mode: 'insensitive' } },
      ...(Number.isSafeInteger(numeric) ? [{ codigo: numeric }] : []),
    ],
  } : {};

  const [items, total] = await Promise.all([
    prisma.veiculo.findMany({
      where,
      orderBy: { codigo: 'asc' },
      skip: (currentPage - 1) * 300,
      take: 300,
    }),
    prisma.veiculo.count({ where }),
  ]);
  return { items, total, page: currentPage, pageSize: 300 };
}

export async function getVeiculo(codigo) {
  let parsed;
  try { parsed = parseCodigo(codigo); } catch { return null; }
  return prisma.veiculo.findUnique({ where: { codigo: parsed } });
}

export async function createVeiculo(body) {
  const data = normalizePayload(body);
  const existing = await prisma.veiculo.findUnique({ where: { codigo: data.codigo } });
  if (existing) throw httpError('Já existe um veículo com este código.', 409);
  return prisma.veiculo.create({ data });
}

export async function updateVeiculo(codigoAtual, body) {
  const current = await getVeiculo(codigoAtual);
  if (!current) return null;
  const data = normalizePayload(body);
  if (data.codigo !== current.codigo) {
    const duplicate = await prisma.veiculo.findUnique({ where: { codigo: data.codigo } });
    if (duplicate) throw httpError('Já existe um veículo com este código.', 409);
  }
  // O Django apenas salva o cadastro. Não altera os nomes/códigos históricos
  // gravados em ALUNO, SERVICO e ABASTECIMENTO quando o veículo é editado.
  return prisma.veiculo.update({ where: { codigo: current.codigo }, data });
}

export async function deleteVeiculo(codigo) {
  const current = await getVeiculo(codigo);
  if (!current) return null;

  return prisma.$transaction(async (tx) => {
    const [alunos, servicos, abastecimentos] = await Promise.all([
      tx.aluno.count({ where: { veiculocodigo: current.codigo } }),
      tx.servico.count({ where: { codigoveiculo: current.codigo } }),
      tx.abastecimento.count({ where: { codigoveiculo: current.codigo } }),
    ]);
    if (alunos || servicos || abastecimentos) {
      throw httpError('Não é possível excluir: há registros vinculados a este veículo.', 409);
    }
    return tx.veiculo.delete({ where: { codigo: current.codigo } });
  });
}
