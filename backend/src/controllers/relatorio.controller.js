import * as service from '../services/relatorio.service.js';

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
