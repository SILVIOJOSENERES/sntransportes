import * as service from '../services/escola.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listEscolas(req.query)); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getEscola(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Escola não encontrada.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createEscola(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateEscola(req.params.codigo, req.body);
    if (!item) return res.status(404).json({ error: 'Escola não encontrada.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteEscola(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Escola não encontrada.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
