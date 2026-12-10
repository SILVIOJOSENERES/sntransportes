import { prisma } from '../config/prisma.js';

const stringFields = {
  nome: 40, rua: 40, complemento: 30, bairro: 20, cidade: 20, uf: 2, cep: 10,
  fone1: 14, fone2: 14, celular: 14, celular2: 14, email: 255, cpf: 11, rg: 10,
  painome: 40, pacpf: 11, maenome: 40, maecpf: 11, situacao: 7, turno: 5,
  diadevencimento: 2, matricula01: 6, serie: 30, nome_guerra01: 20, periodo: 40,
  aluno2: 40, serie2: 20, nome_guerra02: 20,
  matricula02: 6, diadevencimento2: 2, matricula03: 6, aluno3: 40, serie3: 20, nome_guerra03: 20,
  diadevencimento3: 2, obs: 1000,
};
const PAGE_SIZE = 10;
const dateFields = ['datacadastro', 'nascimento', 'nascimento2', 'nascimento3'];
const allowedFields = Object.keys(stringFields);

function parseDayMonth(value, field) {
  const raw = String(value ?? '').trim();
  const match = /^(\d{2})\/(\d{2})$/.exec(raw);
  if (!match) {
    const error = new Error(`Informe ${field} no formato DD/MM.`); error.status = 400; throw error;
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const checkDate = new Date(Date.UTC(2000, month - 1, day));
  if (checkDate.getUTCDate() !== day || checkDate.getUTCMonth() !== month - 1) {
    const error = new Error(`Informe uma data válida para ${field}.`); error.status = 400; throw error;
  }
  return { text: raw, key: `${match[2]}-${match[1]}` };
}

function birthdayParts(value) {
  if (value == null || value === '') return null;
  let year;
  let month;
  let day;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    year = value.getUTCFullYear();
    month = value.getUTCMonth() + 1;
    day = value.getUTCDate();
  } else {
    const raw = String(value).trim();
    const isoDate = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
    const brDate = /^(\d{2})\/(\d{2})(?:\/(\d{4}))?$/.exec(raw);
    if (isoDate) [, year, month, day] = isoDate;
    else if (brDate) [, day, month, year = '2000'] = brDate;
    else return null;
    year = Number(year);
    month = Number(month);
    day = Number(day);
  }

  const checkDate = new Date(Date.UTC(year, month - 1, day));
  if (checkDate.getUTCFullYear() !== year || checkDate.getUTCMonth() !== month - 1 || checkDate.getUTCDate() !== day) return null;
  return {
    day: String(day).padStart(2, '0'),
    month: String(month).padStart(2, '0'),
  };
}

function birthdayKey(value) {
  const parts = birthdayParts(value);
  return parts ? `${parts.month}-${parts.day}` : '';
}

function dateLabel(value) {
  const parts = birthdayParts(value);
  return parts ? `${parts.day}/${parts.month}` : '';
}

function phoneList(aluno) {
  return [aluno.fone1, aluno.fone2, aluno.celular, aluno.celular2]
    .map((phone) => String(phone ?? '').trim())
    .filter(Boolean)
    .join(' ');
}

export async function getAlunosAniversariantes(query = {}) {
  const inicio = parseDayMonth(query.inicio, 'a data inicial');
  const fim = parseDayMonth(query.fim, 'a data final');
  const situacao = String(query.situacao ?? 'TODOS').trim().toUpperCase();
  if (!['TODOS', 'ATIVO', 'INATIVO'].includes(situacao)) {
    const error = new Error('Situação inválida.'); error.status = 400; throw error;
  }
  const currentPage = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const crossesYear = inicio.key > fim.key;
  const alunos = await prisma.aluno.findMany({
    where: {
      ...(situacao === 'TODOS' ? {} : { situacao }),
      OR: [
        { nascimento: { not: null } },
        { nascimento2: { not: null } },
        { nascimento3: { not: null } },
      ],
    },
    select: {
      codigo: true, nascimento: true, nascimento2: true, nascimento3: true,
      matricula01: true, matricula02: true, matricula03: true,
      nome: true, aluno2: true, aluno3: true,
      nome_guerra01: true, nome_guerra02: true, nome_guerra03: true,
      serie: true, serie2: true, serie3: true,
      rua: true, bairro: true, cidade: true,
      fone1: true, fone2: true, celular: true, celular2: true, email: true,
    },
  });
  const siblings = [
    { birth: 'nascimento', matricula: 'matricula01', name: 'nome', callName: 'nome_guerra01', series: 'serie' },
    { birth: 'nascimento2', matricula: 'matricula02', name: 'aluno2', callName: 'nome_guerra02', series: 'serie2' },
    { birth: 'nascimento3', matricula: 'matricula03', name: 'aluno3', callName: 'nome_guerra03', series: 'serie3' },
  ];
  const rows = alunos.flatMap((aluno) => siblings.flatMap((sibling, index) => {
    const birthDate = aluno[sibling.birth];
    const key = birthdayKey(birthDate);
    if (!key || (crossesYear ? key < inicio.key && key > fim.key : key < inicio.key || key > fim.key)) return [];
    return [{
      key: `${aluno.codigo}-${index + 1}`,
      nascimento: dateLabel(birthDate),
      matricula: aluno[sibling.matricula] ?? '',
      nome: aluno[sibling.name] ?? '',
      nomeDeGuerra: aluno[sibling.callName] ?? '',
      serie: aluno[sibling.series] ?? '',
      rua: aluno.rua ?? '', bairro: aluno.bairro ?? '', cidade: aluno.cidade ?? '',
      fones: phoneList(aluno), email: aluno.email ?? '',
      birthKey: key,
    }];
  }));
  rows.sort((a, b) => a.birthKey.localeCompare(b.birthKey) || a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
  const offset = (currentPage - 1) * PAGE_SIZE;
  return {
    items: rows.slice(offset, offset + PAGE_SIZE).map(({ birthKey: _birthKey, ...row }) => row),
    total: rows.length, page: currentPage, pageSize: PAGE_SIZE,
    filtros: { inicio: inicio.text, fim: fim.text, situacao: situacao === 'TODOS' ? 'Todos' : situacao },
  };
}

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
  if (currentCode !== null) {
    const codigo = Number(body.codigo);
    if (!Number.isInteger(codigo) || codigo !== currentCode) {
      const error = new Error('O código do aluno não pode ser alterado.'); error.status = 400; throw error;
    }
    data.codigo = currentCode;
  }

  for (const [field, max] of Object.entries(stringFields)) {
    let value = body[field] == null ? '' : String(body[field]);
    if (field === 'uf') value = value.trim().toUpperCase();
    if (value.length > max) { const error = new Error(`${field}: máximo de ${max} caracteres.`); error.status = 400; throw error; }
    if (field === 'uf' && value && value.length !== 2) { const error = new Error('Informe a UF com duas letras.'); error.status = 400; throw error; }
    data[field] = value === '' ? null : value;
  }
  if (!data.nome) { const error = new Error('O nome do aluno é obrigatório.'); error.status = 400; throw error; }

  for (const field of dateFields) data[field] = parseDate(body[field], field);
  if (currentCode === null && data.datacadastro === null) data.datacadastro = new Date();
  const valor = body.valor === '' || body.valor == null ? null : String(body.valor).replace(',', '.');
  if (valor !== null && !/^\d+(\.\d{1,2})?$/.test(valor)) { const error = new Error('Valor mensal inválido.'); error.status = 400; throw error; }
  data.valor = valor;
  const valorContrato = body.valor_contrato === '' || body.valor_contrato == null ? null : String(body.valor_contrato).replace(',', '.');
  if (valorContrato !== null && !/^\d+(\.\d{1,2})?$/.test(valorContrato)) { const error = new Error('Valor do contrato inválido.'); error.status = 400; throw error; }
  data.valor_contrato = valorContrato;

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
  data.escolacodigo = school?.id ?? null;
  data.escolanome = school?.nome ?? null;
  data.veiculocodigo = vehicle?.id ?? null;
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
  const numericCode = /^\d+$/.test(search) ? Number(search) : null;
  const where = search ? {
    OR: [
      { nome: { contains: search } },
      ...(Number.isSafeInteger(numericCode) && numericCode <= 2147483647 ? [{ codigo: numericCode }] : []),
    ],
  } : {};
  const [items, total] = await Promise.all([
    prisma.aluno.findMany({ where, orderBy: [{ nome: 'asc' }, { codigo: 'asc' }], skip: (currentPage - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.aluno.count({ where }),
  ]);
  return { items, total, page: currentPage, pageSize: PAGE_SIZE };
}

export async function getAlunoFormOptions() {
  const [escolas, veiculos] = await Promise.all([
    prisma.escola.findMany({ orderBy: { nome: 'asc' }, select: { codigo: true, nome: true } }),
    prisma.veiculo.findMany({ orderBy: { nome: 'asc' }, select: { codigo: true, nome: true } }),
  ]);
  return { escolas, veiculos };
}

export async function getAluno(codigo) {
  const numericCode = Number(codigo);
  if (!Number.isSafeInteger(numericCode) || numericCode < -2147483648 || numericCode > 2147483647) return null;
  const aluno = await prisma.aluno.findUnique({ where: { codigo: numericCode } });
  if (!aluno) return null;
  const [school, vehicle] = await Promise.all([
    aluno.escolacodigo === null ? null : prisma.escola.findUnique({
      where: { id: aluno.escolacodigo },
      select: { codigo: true },
    }),
    aluno.veiculocodigo === null ? null : prisma.veiculo.findUnique({
      where: { id: aluno.veiculocodigo },
      select: { codigo: true },
    }),
  ]);
  return {
    ...aluno,
    escolacodigo: school?.codigo ?? null,
    veiculocodigo: vehicle?.codigo ?? null,
  };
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
