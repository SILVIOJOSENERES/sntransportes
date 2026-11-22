import { prisma } from '../config/prisma.js';

const LIMITS = {
  nome: 40,
  referencia: 20,
  fornecedor: 40,
  obs: 500,
  marca: 20,
};

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseCodigo(value) {
  const raw = String(value ?? '').trim();
  if (!/^-?\d+$/.test(raw)) throw httpError('Informe um código numérico válido.');
  const codigo = Number(raw);
  if (!Number.isSafeInteger(codigo) || codigo < -2147483648 || codigo > 2147483647) {
    throw httpError('O código deve ser um número inteiro válido.');
  }
  return codigo;
}

function optionalText(value, field, max) {
  const text = value == null ? '' : String(value).trim();
  if (text.length > max) throw httpError(`O campo ${field} deve ter no máximo ${max} caracteres.`);
  return text;
}

function normalizePayload(body = {}) {
  const codigo = parseCodigo(body.codigo);
  const nome = String(body.nome ?? '').trim().toUpperCase();
  if (!nome) throw httpError('O nome do cadastro é obrigatório.');
  if (nome.length > LIMITS.nome) throw httpError(`O nome deve ter no máximo ${LIMITS.nome} caracteres.`);

  const tipo = String(body.tipo ?? '').trim().toUpperCase();
  if (!['P', 'S'].includes(tipo)) throw httpError('Selecione uma categoria válida: Produto ou Serviço / Oficina.');

  let valor = null;
  if (body.valor !== '' && body.valor != null) {
    const raw = String(body.valor).trim().replace(',', '.');
    if (!/^-?\d+(\.\d{1,2})?$/.test(raw)) throw httpError('Informe um valor monetário válido com até duas casas decimais.');
    valor = raw;
  }

  return {
    codigo,
    nome,
    referencia: optionalText(body.referencia, 'Referência', LIMITS.referencia),
    fornecedor: optionalText(body.fornecedor, 'Fornecedor / Oficina', LIMITS.fornecedor),
    valor,
    obs: optionalText(body.obs, 'Observações', LIMITS.obs),
    marca: optionalText(body.marca, 'Marca', LIMITS.marca),
    tipo,
  };
}

export async function listProdutos({ q = '', tipo = 'P' } = {}) {
  const search = String(q).trim();
  let categoria = String(tipo ?? 'P').trim().toUpperCase();
  if (!['P', 'S', 'TODOS'].includes(categoria)) categoria = 'P';

  const conditions = [];
  if (categoria === 'P') {
    conditions.push({ OR: [{ tipo: 'P' }, { tipo: ' ' }, { tipo: null }] });
  } else if (categoria === 'S') {
    conditions.push({ tipo: 'S' });
  }
  if (search) {
    conditions.push({
      OR: [
        { nome: { contains: search, mode: 'insensitive' } },
        { referencia: { contains: search, mode: 'insensitive' } },
        { fornecedor: { contains: search, mode: 'insensitive' } },
        { marca: { contains: search, mode: 'insensitive' } },
        { obs: { contains: search, mode: 'insensitive' } },
      ],
    });
  }
  const where = conditions.length ? { AND: conditions } : {};
  const [items, total] = await Promise.all([
    prisma.produto.findMany({ where, orderBy: [{ nome: 'asc' }, { codigo: 'asc' }], take: 300 }),
    prisma.produto.count({ where }),
  ]);
  return { items, total, tipo: categoria, pageSize: 300 };
}

export async function getProduto(codigo) {
  let parsed;
  try { parsed = parseCodigo(codigo); } catch { return null; }
  return prisma.produto.findUnique({ where: { codigo: parsed } });
}

export async function createProduto(body) {
  const data = normalizePayload(body);
  const existing = await prisma.produto.findUnique({ where: { codigo: data.codigo } });
  if (existing) throw httpError('Já existe um cadastro com este código.', 409);
  return prisma.produto.create({ data });
}

export async function updateProduto(codigoAtual, body) {
  const current = await getProduto(codigoAtual);
  if (!current) return null;
  const data = normalizePayload(body);
  if (data.codigo !== current.codigo) {
    const duplicate = await prisma.produto.findUnique({ where: { codigo: data.codigo } });
    if (duplicate) throw httpError('Já existe um cadastro com este código.', 409);
  }
  return prisma.produto.update({ where: { codigo: current.codigo }, data });
}

export async function deleteProduto(codigo) {
  const current = await getProduto(codigo);
  if (!current) return null;

  return prisma.$transaction(async (tx) => {
    // Regra de produto_delete no Django: PRODUTO não pode ser excluído
    // quando SERVICO.CODIGOPRODUTO referencia seu código.
    const vinculados = await tx.servico.count({ where: { codigoproduto: current.codigo } });
    if (vinculados) {
      throw httpError('Este cadastro está referenciado em serviços e não pode ser excluído.', 409);
    }
    return tx.produto.delete({ where: { codigo: current.codigo } });
  });
}
