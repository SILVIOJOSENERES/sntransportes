import { prisma } from '../config/prisma.js';

const stringFields = {
  nome: 40, rua: 40, complemento: 30, bairro: 20, cidade: 20, uf: 2, cep: 10,
  fone1: 14, fone2: 14, celular: 14, email: 60, cpf: 11, rg: 10,
  painome: 40, pacpf: 11, maenome: 40, maecpf: 11, situacao: 7, turno: 5,
  diadevencimento: 2, serie: 30, periodo: 40, aluno2: 40, serie2: 20,
  diadevencimento2: 2, aluno3: 40, serie3: 20, diadevencimento3: 2, obs: 1000,
};
const dateFields = ['nascimento', 'nascimento2', 'nascimento3'];
const allowedFields = Object.keys(stringFields);

function parseDate(value, field) {
  if (value === '' || value == null) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const error = new Error(`Data inválida no campo ${field}.`); error.status = 400; throw error;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    const error = new Error(`Data inválida no campo ${field}.`); error.status = 400; throw error;
  }
  return date;
}

async function normalizePayload(body, currentCode = null) {
  const data = {};
  const codigo = Number(body.codigo);
  if (!Number.isInteger(codigo)) {
    const error = new Error('Informe um código inteiro para o aluno.'); error.status = 400; throw error;
  }
  if (currentCode === null) {
    const duplicate = await prisma.aluno.findUnique({ where: { codigo } });
    if (duplicate) { const error = new Error('Já existe um aluno com este código.'); error.status = 409; throw error; }
  } else if (codigo !== currentCode) {
    const duplicate = await prisma.aluno.findUnique({ where: { codigo } });
    if (duplicate) { const error = new Error('Já existe um aluno com este código.'); error.status = 409; throw error; }
  }
  data.codigo = codigo;

  for (const [field, max] of Object.entries(stringFields)) {
    let value = body[field] == null ? '' : String(body[field]);
    if (field === 'uf') value = value.trim().toUpperCase();
    if (value.length > max) { const error = new Error(`${field}: máximo de ${max} caracteres.`); error.status = 400; throw error; }
    if (field === 'uf' && value && value.length !== 2) { const error = new Error('Informe a UF com duas letras.'); error.status = 400; throw error; }
    data[field] = value === '' ? null : value;
  }
  if (!data.nome) { const error = new Error('O nome do aluno é obrigatório.'); error.status = 400; throw error; }

  for (const field of dateFields) data[field] = parseDate(body[field], field);
  const valor = body.valor === '' || body.valor == null ? null : String(body.valor).replace(',', '.');
  if (valor !== null && !/^\d+(\.\d{1,2})?$/.test(valor)) { const error = new Error('Valor mensal inválido.'); error.status = 400; throw error; }
  data.valor = valor;

  const schoolCode = body.escolacodigo === '' || body.escolacodigo == null ? null : Number(body.escolacodigo);
  const vehicleCode = body.veiculocodigo === '' || body.veiculocodigo == null ? null : Number(body.veiculocodigo);
  if (schoolCode !== null && !Number.isInteger(schoolCode)) { const error = new Error('Escola inválida.'); error.status = 400; throw error; }
  if (vehicleCode !== null && !Number.isInteger(vehicleCode)) { const error = new Error('Veículo inválido.'); error.status = 400; throw error; }
  const [school, vehicle] = await Promise.all([
    schoolCode === null ? null : prisma.escola.findUnique({ where: { codigo: schoolCode } }),
    vehicleCode === null ? null : prisma.veiculo.findUnique({ where: { codigo: vehicleCode } }),
  ]);
  if (schoolCode !== null && !school) { const error = new Error('A escola selecionada não foi encontrada.'); error.status = 400; throw error; }
  if (vehicleCode !== null && !vehicle) { const error = new Error('O veículo selecionado não foi encontrado.'); error.status = 400; throw error; }
  data.escolacodigo = school?.codigo ?? null;
  data.escolanome = school?.nome ?? null;
  data.veiculocodigo = vehicle?.codigo ?? null;
  data.veiculonome = vehicle?.nome ?? null;

  // Regra preservada do AlunoForm do Django: DIA, MES e ANO derivam de NASCIMENTO.
  data.dia = data.nascimento ? data.nascimento.toISOString().slice(8, 10) : null;
  data.mes = data.nascimento ? data.nascimento.toISOString().slice(5, 7) : null;
  data.ano = data.nascimento ? data.nascimento.toISOString().slice(0, 4) : null;
  return data;
}

export async function listAlunos({ q = '', page = '1' }) {
  const search = String(q).trim();
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const where = search ? {
    OR: [
      { nome: { contains: search, mode: 'insensitive' } },
      ...( /^\d+$/.test(search) ? [{ codigo: Number(search) }] : []),
    ],
  } : {};
  const [items, total] = await Promise.all([
    prisma.aluno.findMany({ where, orderBy: [{ nome: 'asc' }, { codigo: 'asc' }], skip: (currentPage - 1) * 300, take: 300 }),
    prisma.aluno.count({ where }),
  ]);
  return { items, total, page: currentPage, pageSize: 300 };
}

export async function getAlunoFormOptions() {
  const [escolas, veiculos] = await Promise.all([
    prisma.escola.findMany({ orderBy: { nome: 'asc' }, select: { codigo: true, nome: true } }),
    prisma.veiculo.findMany({ orderBy: { nome: 'asc' }, select: { codigo: true, nome: true } }),
  ]);
  return { escolas, veiculos };
}

export async function getAluno(codigo) {
  return prisma.aluno.findUnique({ where: { codigo: Number(codigo) } });
}

export async function createAluno(body) {
  return prisma.aluno.create({ data: await normalizePayload(body) });
}

export async function updateAluno(codigo, body) {
  const current = await getAluno(codigo);
  if (!current) return null;
  const data = await normalizePayload(body, Number(codigo));
  return prisma.aluno.update({ where: { codigo: Number(codigo) }, data });
}

export async function deleteAluno(codigo) {
  const current = await getAluno(codigo);
  if (!current) return null;
  await prisma.aluno.delete({ where: { codigo: Number(codigo) } });
  return current;
}
