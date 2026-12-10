import { prisma } from '../config/prisma.js';

function uniqueValues(items, field) {
  const values = new Map();
  for (const item of items) {
    const value = item[field];
    if (typeof value !== 'string' || !value.trim()) continue;
    const normalized = value.trim().toLocaleLowerCase('pt-BR');
    if (!values.has(normalized)) values.set(normalized, value.trim());
  }
  return [...values.values()].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
}

export async function getAlunosReportOptions() {
  const [cities, neighborhoods, veiculos, escolas] = await Promise.all([
    prisma.aluno.findMany({ where: { cidade: { not: null } }, distinct: ['cidade'], select: { cidade: true } }),
    prisma.aluno.findMany({ where: { bairro: { not: null } }, distinct: ['bairro'], select: { bairro: true } }),
    prisma.aluno.findMany({ where: { veiculonome: { not: null } }, distinct: ['veiculonome'], select: { veiculonome: true } }),
    prisma.aluno.findMany({ where: { escolanome: { not: null } }, distinct: ['escolanome'], select: { escolanome: true } }),
  ]);

  return {
    cidades: uniqueValues(cities, 'cidade'),
    bairros: uniqueValues(neighborhoods, 'bairro'),
    veiculos: uniqueValues(veiculos, 'veiculonome'),
    escolas: uniqueValues(escolas, 'escolanome'),
  };
}

function compareText(a, b) {
  return String(a ?? '').localeCompare(String(b ?? ''), 'pt-BR', { sensitivity: 'base', numeric: true });
}

function makeStudentRows(aluno, vehicleName, schoolName) {
  const students = [
    { nome: aluno.nome, nomeDeGuerra: aluno.nome_guerra01, matricula: aluno.matricula01, serie: aluno.serie },
    { nome: aluno.aluno2, nomeDeGuerra: aluno.nome_guerra02, matricula: aluno.matricula02, serie: aluno.serie2 },
    { nome: aluno.aluno3, nomeDeGuerra: aluno.nome_guerra03, matricula: aluno.matricula03, serie: aluno.serie3 },
  ];
  const fones = [aluno.fone1, aluno.fone2, aluno.celular]
    .map((phone) => String(phone ?? '').trim())
    .filter(Boolean)
    .join(' ');

  return students
    .filter((student, index) => index === 0 || String(student.nome ?? '').trim())
    .map((student, index) => ({
      key: `${aluno.codigo}-${index}`,
      codigo: aluno.codigo,
      nome: student.nome ?? '',
      nomeDeGuerra: student.nomeDeGuerra ?? '',
      matricula: student.matricula ?? '',
      serie: student.serie ?? '',
      rua: aluno.rua ?? '',
      bairro: aluno.bairro ?? '',
      cidade: aluno.cidade ?? '',
      veiculo: vehicleName ?? '',
      fones,
      escola: schoolName ?? '',
    }));
}

export async function getAlunosReport(query = {}) {
  const cidade = String(query.cidade ?? '').trim();
  const bairro = String(query.bairro ?? '').trim();
  if (cidade.length > 20 || bairro.length > 20) {
    const error = new Error('Cidade ou bairro inválido.');
    error.status = 400;
    throw error;
  }
  const veiculo = String(query.veiculo ?? '').trim();
  const escola = String(query.escola ?? '').trim();
  const situacao = String(query.situacao ?? 'TODOS').trim().toUpperCase();
  if (veiculo.length > 20 || escola.length > 40) {
    const error = new Error('Veículo ou escola inválido.');
    error.status = 400;
    throw error;
  }
  if (!['TODOS', 'ATIVO', 'INATIVO'].includes(situacao)) {
    const error = new Error('Situação inválida.');
    error.status = 400;
    throw error;
  }
  const where = {
    ...(cidade ? { cidade } : {}),
    ...(bairro ? { bairro } : {}),
    ...(veiculo ? { veiculonome: veiculo } : {}),
    ...(escola ? { escolanome: escola } : {}),
    ...(situacao === 'TODOS' ? {} : { situacao }),
  };
  const alunos = await prisma.aluno.findMany({
    where,
    select: {
      codigo: true,
      nome: true,
      nome_guerra01: true,
      nome_guerra02: true,
      nome_guerra03: true,
      matricula01: true,
      matricula02: true,
      matricula03: true,
      serie: true,
      serie2: true,
      serie3: true,
      aluno2: true,
      aluno3: true,
      rua: true,
      bairro: true,
      cidade: true,
      fone1: true,
      fone2: true,
      celular: true,
      veiculocodigo: true,
      veiculonome: true,
      escolacodigo: true,
      escolanome: true,
    },
  });
  const rows = alunos.flatMap((aluno) => makeStudentRows(aluno, aluno.veiculonome, aluno.escolanome));

  rows.sort((a, b) => {
    if (cidade) return compareText(a.cidade, b.cidade) || compareText(a.bairro, b.bairro) || compareText(a.nome, b.nome);
    if (bairro) return compareText(a.bairro, b.bairro) || compareText(a.nome, b.nome);
    if (veiculo && escola) return compareText(a.veiculo, b.veiculo) || compareText(a.escola, b.escola) || compareText(a.nome, b.nome);
    if (veiculo) return compareText(a.veiculo, b.veiculo) || compareText(a.nome, b.nome);
    if (escola) return compareText(a.escola, b.escola) || compareText(a.nome, b.nome);
    return compareText(a.nome, b.nome);
  });

  return {
    filtros: {
      cidade: cidade || 'Todas',
      bairro: bairro || 'Todos',
      veiculo: veiculo || 'Todos',
      escola: escola || 'Todas',
      situacao: situacao === 'TODOS' ? 'Todos' : situacao,
    },
    veiculoSelecionado: Boolean(veiculo),
    total: rows.length,
    items: rows,
  };
}