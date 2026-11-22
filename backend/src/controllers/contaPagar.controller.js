import * as service from '../services/contaPagar.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listContasPagar(req.query)); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getContaPagar(req.params.id);
    if (!item) return res.status(404).json({ error: 'Título a pagar não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createContaPagar(req.params.conta, req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateContaPagar(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: 'Título a pagar não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteContaPagar(req.params.id);
    if (!item) return res.status(404).json({ error: 'Título a pagar não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
