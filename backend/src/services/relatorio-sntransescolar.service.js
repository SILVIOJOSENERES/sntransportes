import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

const REPORTS = {
  'receber-aberto': { title: 'Títulos a receber · em aberto', filters: ['period', 'vehicle', 'school'] },
  'receber-pagos': { title: 'Títulos a receber · pagos', filters: ['period', 'vehicle', 'school'] },
  'receber-pagos-abertos': { title: 'Títulos a receber · pagos + abertos', filters: ['period', 'vehicle', 'school'] },
  'pagar-aberto': { title: 'Títulos a pagar · em aberto', filters: ['period'] },
  'pagar-pagos': { title: 'Títulos a pagar · pagos', filters: ['period'] },
  'pagar-pagos-abertos': { title: 'Títulos a pagar · pagos + abertos', filters: ['period'] },
  'alunos-cidade': { title: 'Cadastro geral de alunos · cidade/bairro/nome', filters: ['vehicle', 'school'] },
  'alunos-veiculo': { title: 'Cadastro geral de alunos · veículo/nome', filters: ['vehicle', 'school'] },
  aniversariantes: { title: 'Lista de aniversário', filters: ['period'] },
  'abastecimentos-veiculo': { title: 'Abastecimentos por veículo', filters: ['period', 'vehicle'] },
  'servicos-executados': { title: 'Serviços executados', filters: ['period', 'vehicle'] },
  'viagens-veiculo': { title: 'Viagens realizadas por veículo', filters: ['period', 'vehicle'] },
  'viagens-motorista': { title: 'Viagens realizadas por motorista', filters: ['period', 'driver'] },
  'pagar-credor-aberto': { title: 'A pagar por credor · em aberto', filters: ['period', 'creditor'] },
  'pagar-credor-pagos': { title: 'Pagos por credor', filters: ['period', 'creditor'] },
};

const studentRows = Prisma.sql`
  SELECT ID AS aluno_id, CODIGO AS codigo, NOME AS nome, RUA AS rua, BAIRRO AS bairro,
    CIDADE AS cidade, FONE1 AS fone1, FONE2 AS fone2, CELULAR AS celular,
    VEICULOID AS veiculo_id, ESCOLAID AS escola_id, NASCIMENTO AS nascimento
  FROM ALUNO
  UNION ALL
  SELECT ID, CODIGO, ALUNO2, RUA, BAIRRO, CIDADE, FONE1, FONE2, CELULAR,
    VEICULOID, ESCOLAID, NASCIMENTO2
  FROM ALUNO WHERE COALESCE(TRIM(ALUNO2), '') <> ''
  UNION ALL
  SELECT ID, CODIGO, ALUNO3, RUA, BAIRRO, CIDADE, FONE1, FONE2, CELULAR,
    VEICULOID, ESCOLAID, NASCIMENTO3
  FROM ALUNO WHERE COALESCE(TRIM(ALUNO3), '') <> ''
`;

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseDate(value, label) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw httpError(`Informe uma data válida para ${label}.`);
  const date = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) {
    throw httpError(`Informe uma data válida para ${label}.`);
  }
  return raw;
}

function parseId(value, label) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  if (!/^\d+$/.test(raw)) throw httpError(`Selecione ${label} válido.`);
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    throw httpError(`Selecione ${label} válido.`);
  }
  return id;
}

function parseFilters(query, report) {
  const filters = {};
  if (report.filters.includes('period')) {
    filters.start = parseDate(query.inicio, 'a data inicial');
    filters.end = parseDate(query.fim, 'a data final');
    if (filters.start && filters.end && filters.start > filters.end) {
      throw httpError('A data final não pode ser anterior à data inicial.');
    }
  }
  if (report.filters.includes('vehicle')) filters.vehicle = parseId(query.veiculo, 'um veículo');
  if (report.filters.includes('school')) filters.school = parseId(query.escola, 'uma escola');
  if (report.filters.includes('driver')) filters.driver = parseId(query.motorista, 'um motorista');
  if (report.filters.includes('creditor')) filters.creditor = parseId(query.credor, 'um credor');
  return filters;
}

function dateConditions(column, filters) {
  const conditions = [];
  if (filters.start) conditions.push(Prisma.sql`${Prisma.raw(column)} >= ${filters.start}`);
  if (filters.end) conditions.push(Prisma.sql`${Prisma.raw(column)} <= ${filters.end}`);
  return conditions;
}

function where(conditions) {
  return Prisma.sql`WHERE ${conditions.length ? Prisma.join(conditions, ' AND ') : Prisma.sql`1 = 1`}`;
}

function currencyCents(value) {
  const raw = String(value ?? '0').trim();
  const negative = raw.startsWith('-');
  const [whole = '0', fraction = ''] = raw.replace(/^-/, '').split('.');
  const cents = BigInt(whole || '0') * 100n + BigInt((fraction + '00').slice(0, 2));
  return negative ? -cents : cents;
}

function currencyString(cents) {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  return `${negative ? '-' : ''}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
}

function sumCurrency(rows, field) {
  return currencyString(rows.reduce((total, row) => total + currencyCents(row[field]), 0n));
}

function reportResult(definition, filters, columns, rows, summary = []) {
  return { title: definition.title, filters, columns, rows, summary };
}

function studentConditions(filters) {
  const conditions = [Prisma.sql`COALESCE(TRIM(p.nome), '') <> ''`, Prisma.sql`a.SITUACAO = 'ATIVO'`];
  if (filters.vehicle != null) conditions.push(Prisma.sql`a.VEICULOID = ${filters.vehicle}`);
  if (filters.school != null) conditions.push(Prisma.sql`a.ESCOLAID = ${filters.school}`);
  return conditions;
}

async function getStudentReport(slug, filters, definition) {
  const columns = [
    { key: 'nome', label: 'Nome' },
    { key: 'rua', label: 'Rua' },
    { key: 'bairro', label: 'Bairro' },
    { key: 'cidade', label: 'Cidade' },
    { key: 'telefones', label: 'Fones' },
  ];
  const order = slug === 'alunos-cidade'
    ? Prisma.sql`p.cidade, p.codigo, p.bairro, p.nome`
    : Prisma.sql`v.NOME, p.nome`;
  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT p.codigo, p.nome, p.rua, p.bairro, p.cidade,
      CONCAT_WS(' ', NULLIF(p.fone1, ''), NULLIF(p.fone2, ''), NULLIF(p.celular, '')) AS telefones
    FROM (${studentRows}) p
    INNER JOIN ALUNO a ON a.ID = p.aluno_id
    LEFT JOIN VEICULO v ON v.ID = p.veiculo_id
    ${where(studentConditions(filters))}
    ORDER BY ${order}
  `);
  return reportResult(definition, filters, columns, rows, [{ label: 'Total de alunos', value: rows.length, type: 'number' }]);
}

async function getBirthdayReport(filters, definition) {
  const start = filters.start ? Number(filters.start.slice(5, 7) + filters.start.slice(8, 10)) : null;
  const end = filters.end ? Number(filters.end.slice(5, 7) + filters.end.slice(8, 10)) : null;
  const conditions = [
    Prisma.sql`COALESCE(TRIM(p.nome), '') <> ''`,
    Prisma.sql`a.SITUACAO = 'ATIVO'`,
    Prisma.sql`p.nascimento IS NOT NULL`,
  ];
  if (start != null && end != null) {
    const birthdayKey = Prisma.sql`(MONTH(p.nascimento) * 100 + DAY(p.nascimento))`;
    if (start <= end) conditions.push(Prisma.sql`${birthdayKey} BETWEEN ${start} AND ${end}`);
    else conditions.push(Prisma.sql`(${birthdayKey} >= ${start} OR ${birthdayKey} <= ${end})`);
  } else if (start != null) {
    conditions.push(Prisma.sql`(MONTH(p.nascimento) * 100 + DAY(p.nascimento)) = ${start}`);
  } else if (end != null) {
    conditions.push(Prisma.sql`(MONTH(p.nascimento) * 100 + DAY(p.nascimento)) = ${end}`);
  }
  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT p.codigo, p.nome, p.rua, p.bairro, p.cidade, p.fone1,
      DATE_FORMAT(p.nascimento, '%d/%m') AS aniversario
    FROM (${studentRows}) p
    INNER JOIN ALUNO a ON a.ID = p.aluno_id
    ${where(conditions)}
    ORDER BY p.nome
  `);
  return reportResult(definition, filters, [
    { key: 'nome', label: 'Nome' }, { key: 'rua', label: 'Rua' },
    { key: 'bairro', label: 'Bairro' }, { key: 'cidade', label: 'Cidade' },
    { key: 'fone1', label: 'Fone' }, { key: 'aniversario', label: 'Aniversário' },
  ], rows, [{ label: 'Total de alunos', value: rows.length, type: 'number' }]);
}

async function getReceivableReport(slug, filters, definition) {
  const conditions = [
    Prisma.sql`(r.TIPO IS NULL OR r.TIPO <> 'C')`,
  ];
  conditions.push(...dateConditions(slug === 'receber-pagos' ? 'r.PAGAMENTO' : 'r.VENCIMENTO', filters));
  if (slug === 'receber-aberto') conditions.push(Prisma.sql`r.PAGAMENTO IS NULL`);
  if (slug === 'receber-pagos') conditions.push(Prisma.sql`r.PAGAMENTO IS NOT NULL`);
  if (filters.vehicle != null) conditions.push(Prisma.sql`a.VEICULOID = ${filters.vehicle}`);
  if (filters.school != null) conditions.push(Prisma.sql`a.ESCOLAID = ${filters.school}`);

  const valueField = slug === 'receber-pagos' ? 'valor_pago' : 'valor';
  const dateField = slug === 'receber-pagos' ? 'pagamento' : 'vencimento';
  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT r.NOME AS aluno, r.ANO AS ano, r.MES AS mes, r.VENCIMENTO AS vencimento,
      r.PAGAMENTO AS pagamento, ${Prisma.raw(slug === 'receber-pagos' ? 'r.VALORPAGO' : 'r.VALORREAL')} AS ${Prisma.raw(valueField)}
    FROM TITULOR r
    INNER JOIN ALUNO a ON a.CODIGO = r.ALUNO
    ${where(conditions)}
    ORDER BY ${Prisma.raw(slug === 'receber-pagos' ? 'r.PAGAMENTO' : 'r.VENCIMENTO')}, r.NOME
  `);
  const columns = [
    { key: 'aluno', label: 'Aluno' }, { key: 'ano', label: 'Ano' },
    { key: 'mes', label: 'Mês' }, { key: dateField, label: slug === 'receber-pagos' ? 'Pagamento' : 'Vencimento', type: 'date' },
    { key: valueField, label: 'Valor', type: 'currency' },
  ];
  return reportResult(definition, filters, columns, rows, [
    { label: slug === 'receber-pagos' ? 'Total pago' : slug === 'receber-aberto' ? 'Total a receber' : 'Total (pagos + abertos)', value: sumCurrency(rows, valueField), type: 'currency' },
  ]);
}

async function getPayableReport(slug, filters, definition) {
  const conditions = [];
  conditions.push(...dateConditions(slug === 'pagar-pagos' || slug === 'pagar-credor-pagos' ? 'p.PAGAMENTO' : 'p.VENCIMENTO', filters));
  if (slug === 'pagar-aberto' || slug === 'pagar-credor-aberto') conditions.push(Prisma.sql`p.PAGAMENTO IS NULL`);
  if (slug === 'pagar-pagos' || slug === 'pagar-credor-pagos') conditions.push(Prisma.sql`p.PAGAMENTO IS NOT NULL`);
  if (filters.creditor != null) conditions.push(Prisma.sql`p.PLANOCONTAID = ${filters.creditor}`);
  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT p.DESCRICAO AS credor, p.DOCUMENTO AS documento, p.VENCIMENTO AS vencimento,
      p.PAGAMENTO AS pagamento, p.REFERENCIA AS referencia, p.VALORREAL AS valor_real,
      p.VALORPAGO AS valor_pago, p.PAGAMENTO IS NULL AS aberto
    FROM TITULOP p
    ${where(conditions)}
    ORDER BY ${Prisma.raw(slug === 'pagar-pagos' || slug === 'pagar-credor-pagos' ? 'p.PAGAMENTO' : 'p.VENCIMENTO')}, p.DESCRICAO
  `);
  const perCreditor = slug === 'pagar-credor-aberto' || slug === 'pagar-credor-pagos';
  const allStatuses = slug === 'pagar-pagos-abertos';
  const paidOnly = slug === 'pagar-pagos' || slug === 'pagar-credor-pagos';
  const columns = [
    ...(perCreditor ? [] : [{ key: 'credor', label: 'Credor' }]),
    { key: 'documento', label: 'Documento' },
    { key: 'vencimento', label: 'Vencimento', type: 'date' },
    ...(allStatuses || paidOnly ? [{ key: 'pagamento', label: 'Pagamento', type: 'date' }] : []),
    ...(perCreditor ? [{ key: 'referencia', label: 'Referência' }] : []),
    { key: paidOnly ? 'valor_pago' : 'valor_real', label: 'Valor', type: 'currency' },
  ];
  let summary;
  if (allStatuses) {
    summary = [
      { label: 'Total em aberto', value: sumCurrency(rows.filter((row) => row.aberto).map((row) => ({ valor_real: row.valor_real })), 'valor_real'), type: 'currency' },
      { label: 'Total pago', value: sumCurrency(rows.filter((row) => !row.aberto).map((row) => ({ valor_real: row.valor_real })), 'valor_real'), type: 'currency' },
      { label: 'Valor total', value: sumCurrency(rows, 'valor_real'), type: 'currency' },
    ];
  } else {
    summary = [{ label: paidOnly ? 'Total pago' : 'Total a pagar', value: sumCurrency(rows, paidOnly ? 'valor_pago' : 'valor_real'), type: 'currency' }];
  }
  return reportResult(definition, filters, columns, rows, summary);
}

async function getServiceReport(filters, definition) {
  const conditions = dateConditions('s.DATADOSERVICO', filters);
  if (filters.vehicle != null) conditions.push(Prisma.sql`s.VEICULOID = ${filters.vehicle}`);
  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT s.DATADOSERVICO AS data, s.LOCALDOSERVICO AS local,
      s.MAODEOBRA AS mao_obra, s.VALORPECAS AS valor_pecas, s.VALOR AS valor_total
    FROM SERVICO s
    ${where(conditions)}
    ORDER BY s.DATADOSERVICO
  `);
  return reportResult(definition, filters, [
    { key: 'data', label: 'Data', type: 'date' }, { key: 'local', label: 'Local' },
    { key: 'mao_obra', label: 'Mão de obra', type: 'currency' },
    { key: 'valor_pecas', label: 'Peças', type: 'currency' },
    { key: 'valor_total', label: 'Total', type: 'currency' },
  ], rows, [
    { label: 'Mão de obra', value: sumCurrency(rows, 'mao_obra'), type: 'currency' },
    { label: 'Valor das peças', value: sumCurrency(rows, 'valor_pecas'), type: 'currency' },
    { label: 'Total dos serviços', value: currencyString(rows.reduce((total, row) => total + currencyCents(row.mao_obra) + currencyCents(row.valor_pecas), 0n)), type: 'currency' },
  ]);
}

async function getFuelReport(filters, definition) {
  const conditions = dateConditions('a.DATA', filters);
  if (filters.vehicle != null) conditions.push(Prisma.sql`a.VEICULOID = ${filters.vehicle}`);
  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT a.DATA AS data, a.KMINICIAL AS km_inicial, a.KMFINAL AS km_final,
      a.KMPERCORRIDO AS km_percorrido, a.QTDLITRO AS litros, a.VALORTOTAL AS valor_total,
      a.VALORLITRO AS valor_litro, a.FORNECEDOR AS fornecedor, a.MOTORISTA AS motorista
    FROM ABASTECIMENTO a
    ${where(conditions)}
    ORDER BY a.KMFINAL
  `);
  const litersText = sumCurrency(rows, 'litros');
  const liters = Number(litersText);
  const kilometers = rows.reduce((total, row) => total + Number(row.km_percorrido ?? 0), 0);
  const totalCost = sumCurrency(rows, 'valor_total');
  const summary = [
    { label: 'Quilometragem inicial', value: rows[0]?.km_inicial ?? 0, type: 'number' },
    { label: 'Quilometragem final', value: rows.at(-1)?.km_final ?? 0, type: 'number' },
    { label: 'Quilômetros percorridos', value: kilometers, type: 'number' },
    { label: 'Custo total', value: totalCost, type: 'currency' },
    { label: 'Litros de combustível', value: litersText, type: 'number' },
    { label: 'Quilômetros por litro', value: liters > 0 ? kilometers / liters : null, type: 'number' },
  ];
  return reportResult(definition, filters, [
    { key: 'data', label: 'Data', type: 'date' }, { key: 'km_inicial', label: 'Km antes', type: 'number' },
    { key: 'km_final', label: 'Km atual', type: 'number' }, { key: 'km_percorrido', label: 'Km percorridos', type: 'number' },
    { key: 'litros', label: 'Litros', type: 'number' }, { key: 'valor_total', label: 'Valor total', type: 'currency' },
    { key: 'valor_litro', label: 'Valor/litro', type: 'currency' }, { key: 'fornecedor', label: 'Fornecedor' },
    { key: 'motorista', label: 'Motorista' },
  ], rows, summary);
}

async function getTripReport(slug, filters, definition) {
  const conditions = dateConditions('v.DATA', filters);
  if (filters.vehicle != null) conditions.push(Prisma.sql`v.VEICULOID = ${filters.vehicle}`);
  if (filters.driver != null) conditions.push(Prisma.sql`v.MOTORISTAID = ${filters.driver}`);
  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT v.DATA AS data, v.VEICULO AS veiculo, v.MOTORISTA AS motorista,
      v.DESTINO AS destino, v.VALOR AS valor
    FROM VIAGEM v
    ${where(conditions)}
    ORDER BY v.DATA
  `);
  return reportResult(definition, filters, [
    { key: 'data', label: 'Data', type: 'date' }, { key: 'veiculo', label: 'Veículo' },
    { key: 'motorista', label: 'Motorista' }, { key: 'destino', label: 'Destino' },
    { key: 'valor', label: 'Valor', type: 'currency' },
  ], rows, [{ label: 'Valor total', value: sumCurrency(rows, 'valor'), type: 'currency' }]);
}

export async function getSnTransEscolarReportOptions() {
  const [veiculos, escolas, motoristas, credores] = await Promise.all([
    prisma.$queryRaw`SELECT ID AS id, CODIGO AS codigo, NOME AS nome FROM VEICULO ORDER BY NOME, CODIGO`,
    prisma.$queryRaw`SELECT ID AS id, CODIGO AS codigo, NOME AS nome FROM ESCOLA ORDER BY NOME, CODIGO`,
    prisma.$queryRaw`SELECT ID AS id, NOME AS nome FROM MOTORISTA ORDER BY NOME`,
    prisma.$queryRaw`SELECT ID AS id, CONTA AS conta, DESCRICAO AS descricao FROM PLANOCONTA ORDER BY DESCRICAO`,
  ]);
  return { veiculos, escolas, motoristas, credores };
}

export async function getSnTransEscolarReport(slug, query = {}) {
  const definition = REPORTS[slug];
  if (!definition) throw httpError('Relatório não encontrado.', 404);
  const filters = parseFilters(query, definition);
  if (slug === 'alunos-cidade' || slug === 'alunos-veiculo') return getStudentReport(slug, filters, definition);
  if (slug === 'aniversariantes') return getBirthdayReport(filters, definition);
  if (slug.startsWith('receber-')) return getReceivableReport(slug, filters, definition);
  if (slug.startsWith('pagar-')) return getPayableReport(slug, filters, definition);
  if (slug === 'abastecimentos-veiculo') return getFuelReport(filters, definition);
  if (slug === 'servicos-executados') return getServiceReport(filters, definition);
  return getTripReport(slug, filters, definition);
}

export async function getSnTransEscolarReportCsv(slug, query = {}) {
  const report = await getSnTransEscolarReport(slug, query);
  const rows = [report.columns.map((column) => column.label)];
  for (const row of report.rows) {
    rows.push(report.columns.map((column) => {
      const value = row[column.key];
      return value instanceof Date ? value.toISOString().slice(0, 10) : value ?? '';
    }));
  }
  if (report.summary.length) {
    rows.push([]);
    rows.push(...report.summary.map((item) => [item.label, item.value]));
  }
  const csv = rows.map((row) => row.map((value) => {
    const text = value == null ? '' : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  }).join(';')).join('\r\n');
  return `\uFEFF${csv}`;
}
