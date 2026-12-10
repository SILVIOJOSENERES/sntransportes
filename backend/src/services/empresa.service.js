import { prisma } from '../config/prisma.js';

const FIELDS = [
  'nome', 'endereco1', 'endereco2', 'endereco3', 'endereco4',
  'bairro', 'cidade', 'estado', 'cep', 'cnpj', 'inscricao',
];
const MAX = Object.fromEntries(FIELDS.map((field) => [field, 40]));

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function normalize(body = {}) {
  const data = {};
  for (const field of FIELDS) {
    const value = body[field] == null ? '' : String(body[field]).trim();
    if (value.length > MAX[field]) {
      throw httpError(`O campo ${field} deve ter no máximo 40 caracteres.`);
    }
    data[field] = value;
  }
  if (!data.nome) throw httpError('O nome da empresa é obrigatório.');
  return data;
}

function serialize(item) {
  if (!item) return null;
  return { ...item, id: item.id.toString() };
}

export async function getEmpresa() {
  const [item, total] = await Promise.all([
    prisma.empresa.findFirst({ orderBy: { id: 'asc' } }),
    prisma.empresa.count(),
  ]);
  return {
    item: serialize(item),
    total,
    multiplosRegistros: total > 1,
  };
}

// Replica empresa_config: sempre carrega/atualiza o primeiro registro.
// Se a tabela estiver vazia, cria o primeiro cadastro. Nunca cria um segundo registro.
export async function saveEmpresa(body) {
  const data = normalize(body);
  return prisma.$transaction(async (tx) => {
    const lockName = 'transporte.empresa.singleton';
    const lockResult = await tx.$queryRaw`SELECT GET_LOCK(${lockName}, 10) AS acquired`;
    if (Number(lockResult[0]?.acquired) !== 1) {
      throw httpError('Não foi possível bloquear o cadastro da empresa. Tente novamente.', 409);
    }

    try {
      const current = await tx.empresa.findFirst({ orderBy: { id: 'asc' } });
      const saved = current
        ? await tx.empresa.update({ where: { id: current.id }, data })
        : await tx.empresa.create({ data });
      const total = await tx.empresa.count();
      return {
        item: serialize(saved),
        total,
        multiplosRegistros: total > 1,
      };
    } finally {
      await tx.$queryRaw`SELECT RELEASE_LOCK(${lockName}) AS released`;
    }
  });
}
