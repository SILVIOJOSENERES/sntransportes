import { prisma } from '../config/prisma.js';

// Regras transcritas de Motorista, MotoristaForm e views.py do Django.
const limits = {
  nome: 40,
  rg: 20,
  cpf: 14,
  telefone: 20,
  rua: 100,
  bairro: 20,
  cidade: 60,
  estado: 2,
  cep: 10,
  referencia: 100,
  cnh: 20,
  fones: 100,
};

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function normalizePayload(body = {}, { creating = false } = {}) {
  const data = {};
  for (const [field, maxLength] of Object.entries(limits)) {
    let value = body[field] == null ? '' : String(body[field]).trim();
    if (field === 'nome') value = value.toUpperCase();
    if (field === 'estado') value = value.toUpperCase() || (creating ? 'PE' : '');
    if (value.length > maxLength) {
      throw httpError(`${field.toUpperCase()}: máximo de ${maxLength} caracteres.`);
    }
    data[field] = value === '' ? null : value;
  }

  // O formulário Django exige somente NOME. CPF é apenas removido de espaços.
  if (!data.nome) throw httpError('O nome do motorista é obrigatório.');
  if (data.cpf !== null) data.cpf = data.cpf.trim();

  const observacao = body.observacao == null ? '' : String(body.observacao);
  data.observacao = observacao === '' ? null : observacao;
  return data;
}

async function hasOperationalLinks(client, nome) {
  const [viagens, abastecimentos] = await Promise.all([
    client.viagem.count({ where: { motorista: nome } }),
    client.abastecimento.count({ where: { motorista: nome } }),
  ]);
  return viagens > 0 || abastecimentos > 0;
}

export async function listMotoristas({ q = '', page = '1' } = {}) {
  const search = String(q).trim();
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const where = search ? {
    OR: [
      { nome: { contains: search } },
      { cpf: { contains: search } },
      { rg: { contains: search } },
      { cidade: { contains: search } },
    ],
  } : {};

  const [items, total] = await Promise.all([
    prisma.motorista.findMany({
      where,
      orderBy: [{ nome: 'asc' }, { id: 'asc' }],
      skip: (currentPage - 1) * 300,
      take: 300,
    }),
    prisma.motorista.count({ where }),
  ]);
  return { items, total, page: currentPage, pageSize: 300 };
}

export async function getMotorista(id) {
  const parsedId = Number(id);
  if (!Number.isSafeInteger(parsedId) || parsedId <= 0) return null;
  return prisma.motorista.findUnique({ where: { id: parsedId } });
}

export async function createMotorista(body) {
  return prisma.motorista.create({ data: normalizePayload(body, { creating: true }) });
}

export async function updateMotorista(id, body) {
  const current = await getMotorista(id);
  if (!current) return null;
  const data = normalizePayload(body);

  return prisma.$transaction(async (tx) => {
    if (data.nome !== current.nome) {
      const duplicateNames = await tx.motorista.count({ where: { nome: current.nome } });
      const possuiVinculo = await hasOperationalLinks(tx, current.nome);

      // Regra do Django: nomes duplicados com vínculo operacional não podem
      // ser renomeados porque VIAGEM/ABASTECIMENTO guardam somente o nome.
      if (duplicateNames > 1 && possuiVinculo) {
        throw httpError('Não foi possível alterar o nome: existem motoristas com o mesmo nome e registros operacionais vinculados.', 409);
      }
      if (possuiVinculo && data.nome.length > 20) {
        throw httpError('O novo nome deve ter no máximo 20 caracteres enquanto houver registros operacionais vinculados.', 409);
      }

      if (possuiVinculo) {
        await tx.viagem.updateMany({ where: { motorista: current.nome }, data: { motorista: data.nome } });
        await tx.abastecimento.updateMany({ where: { motorista: current.nome }, data: { motorista: data.nome } });
      }
    }

    return tx.motorista.update({ where: { id: current.id }, data });
  });
}

export async function deleteMotorista(id) {
  const current = await getMotorista(id);
  if (!current) return null;

  const possuiVinculo = await hasOperationalLinks(prisma, current.nome);
  if (possuiVinculo) {
    throw httpError('Não é possível excluir: o nome deste motorista está vinculado a viagens ou abastecimentos.', 409);
  }

  await prisma.motorista.delete({ where: { id: current.id } });
  return current;
}
