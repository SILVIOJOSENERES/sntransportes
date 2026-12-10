import * as service from '../services/relatorio.service.js';
import * as alunosService from '../services/relatorio-alunos.service.js';
import * as snTransEscolarService from '../services/relatorio-sntransescolar.service.js';

export async function alunosOptions(_req, res, next) {
  try {
    res.json(await alunosService.getAlunosReportOptions());
  } catch (error) {
    next(error);
  }
}

export async function alunos(req, res, next) {
  try {
    res.json(await alunosService.getAlunosReport(req.query));
  } catch (error) {
    next(error);
  }
}

export async function operacional(req, res, next) {
  try {
    res.json(await service.getRelatorioOperacional(req.query));
  } catch (error) {
    next(error);
  }
}

export async function operacionalCsv(req, res, next) {
  try {
    const csv = await service.getRelatorioOperacionalCsv(req.query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="relatorio_operacional_transporte.csv"');
    res.send(csv);
  } catch (error) {
    next(error);
  }
}

export async function titulosPagar(req, res, next) {
  try {
    res.json(await service.getTitulosPagarReport(req.query));
  } catch (error) {
    next(error);
  }
}

export async function snTransEscolarOptions(_req, res, next) {
  try {
    res.json(await snTransEscolarService.getSnTransEscolarReportOptions());
  } catch (error) {
    next(error);
  }
}

export async function snTransEscolar(req, res, next) {
  try {
    res.json(await snTransEscolarService.getSnTransEscolarReport(req.params.slug, req.query));
  } catch (error) {
    next(error);
  }
}

export async function snTransEscolarCsv(req, res, next) {
  try {
    const csv = await snTransEscolarService.getSnTransEscolarReportCsv(req.params.slug, req.query);
    const filename = req.params.slug.replace(/[^a-z0-9-]/gi, '');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="relatorio_${filename}.csv"`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
}
