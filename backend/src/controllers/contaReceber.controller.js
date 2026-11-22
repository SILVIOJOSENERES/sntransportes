import * as service from '../services/contaReceber.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listContasReceber(req.query)); } catch (error) { next(error); }
}
export async function options(_req, res, next) {
  try { res.json(await service.getContaReceberOptions()); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getContaReceber(req.params.id);
    if (!item) return res.status(404).json({ error: 'Título a receber não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createContaReceber(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateContaReceber(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: 'Título a receber não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteContaReceber(req.params.id);
    if (!item) return res.status(404).json({ error: 'Título a receber não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
