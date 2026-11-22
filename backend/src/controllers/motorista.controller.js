import * as service from '../services/motorista.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listMotoristas(req.query)); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getMotorista(req.params.id);
    if (!item) return res.status(404).json({ error: 'Motorista não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createMotorista(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateMotorista(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: 'Motorista não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteMotorista(req.params.id);
    if (!item) return res.status(404).json({ error: 'Motorista não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
