import * as service from '../services/viagem.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listViagens(req.query)); } catch (error) { next(error); }
}
export async function options(_req, res, next) {
  try { res.json(await service.getViagemOptions()); } catch (error) { next(error); }
}
export async function reportOptions(_req, res, next) {
  try { res.json(await service.getViagemReportOptions()); } catch (error) { next(error); }
}
export async function report(req, res, next) {
  try { res.json(await service.getViagemReport(req.query)); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getViagem(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Viagem não encontrada.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createViagem(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateViagem(req.params.codigo, req.body);
    if (!item) return res.status(404).json({ error: 'Viagem não encontrada.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteViagem(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Viagem não encontrada.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
